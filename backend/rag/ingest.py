
import os
import re
from dotenv import load_dotenv

from langchain_community.document_loaders import PyPDFLoader
from langchain_mistralai import MistralAIEmbeddings
from langchain_chroma import Chroma
from langchain_core.documents import Document

load_dotenv()

PDF_PATH = "../requirements/business_requirements.pdf"
DB_PATH = "./rag/vectorStore/chroma-db"

loader = PyPDFLoader(PDF_PATH)
pages = loader.load()

full_text = "\n".join(page.page_content for page in pages)

pattern = r"(?=BR-\d+:)"

requirements = re.split(pattern, full_text)

documents = []

for requirement in requirements:

    requirement = requirement.strip()

    if not requirement:
        continue

    match = re.match(r"(BR-\d+):", requirement)

    if match:

        requirement_id = match.group(1)

        documents.append(
            Document(
                page_content=requirement,
                metadata={
                    "requirement_id": requirement_id,
                    "source": "business_requirements.pdf"
                }
            )
        )

embeddings = MistralAIEmbeddings(
    model="mistral-embed",
    api_key=os.getenv("MISTRAL_API_KEY")
)

vector_store = Chroma.from_documents(
    documents=documents,
    embedding=embeddings,
    persist_directory=DB_PATH,
    collection_name="business_requirements"
)

print(f"Stored {len(documents)} requirements in ChromaDB")

for doc in documents:
    print(doc.metadata["requirement_id"])
