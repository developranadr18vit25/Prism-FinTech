
import os
from typing import TypedDict

from dotenv import load_dotenv

from langchain_groq import ChatGroq
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma


load_dotenv()

class PRState(TypedDict, total=False):

    pr_title: str
    pr_description: str

    changed_functions: list
    affected_functions: list

    function_code: dict

    retrieved_requirements: str
    business_impact_analysis: str


embeddings = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)

vector_store = Chroma(
    collection_name="business_requirements",
    embedding_function=embeddings,
    persist_directory="./rag/vectorStore/chroma-db"
)

llm = ChatGroq(
    model="openai/gpt-oss-120b",
    temperature=0,
    api_key=os.getenv("GROQ_API_KEY")
)

def business_impact_node(state: PRState):

    pr_title = state["pr_title"]
    pr_description = state["pr_description"]

    changed_functions = state["changed_functions"]
    affected_functions = state["affected_functions"]

    function_code = state["function_code"]

    code_context = "\n\n".join(
        f"Function: {function_name}\nCode:\n{code}"
        for function_name, code in function_code.items()
    )

    query = f"""
    PR Title: {pr_title}

    PR Description: {pr_description}

    Changed Functions: {changed_functions}

    Affected Functions: {affected_functions}

    Function Code:
    {code_context}

    Identify relevant business requirements concerning
    these changes and affected functionalities.
    """

    relevant_docs = vector_store.similarity_search(
        query,
        k=4
    )

    retrieved_requirements = "\n\n".join(
        doc.page_content for doc in relevant_docs
    )


    prompt = f"""
    You are a Business Impact Analysis Agent
    reviewing a GitHub Pull Request.

    PR Title:
    {pr_title}

    PR Description:
    {pr_description}

    Changed Functions:
    {changed_functions}

    Affected Functions:
    {affected_functions}

    Relevant Source Code:
    {code_context}

    Retrieved Business Requirements:
    {retrieved_requirements}

    Analyse the potential business impact of this PR.

    Identify:

    1. Which business functionalities are affected?
    2. What potential business impact could these changes cause?
    3. Which business requirements are relevant?
    4. Do the changes potentially violate any requirements?
    5. Explain your reasoning using evidence from the
       supplied code and requirements.

    Important:
    - Do not invent business requirements.
    - Do not claim a violation without sufficient evidence.
    - Distinguish confirmed issues from potential risks.
    - If information is insufficient, explicitly say so.
    """

    response = llm.invoke(prompt)

    business_impact_analysis = response.content

    return {
        "retrieved_requirements": retrieved_requirements,
        "business_impact_analysis": business_impact_analysis
    }
