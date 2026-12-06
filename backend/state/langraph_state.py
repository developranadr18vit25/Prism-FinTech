from typing import TypedDict
from langgraph.graph import StateGraph, START, END
from nodes.business_impact import business_impact_node


class PRState(TypedDict, total=False):

    pr_title: str
    pr_description: str

    changed_functions: list
    affected_functions: list
    function_code: dict
    
    retrieved_requirements: str
    business_impact_analysis: str
    


workflow = StateGraph(PRState)
workflow.add_node("business_impact", business_impact_node)

workflow.add_edge(START, "business_impact")
workflow.add_edge("business_impact", END)

app = workflow.compile()

initial_state = {
    "pr_title": "Update checkout functionality",
    "pr_description": "Modified the payment processing logic.",
    "changed_functions": ["checkout"],
    "affected_functions": ["processPayment"],
    "function_code": {
        "checkout": "def checkout(): processPayment()"
    }
}

result = app.invoke(initial_state)

print("\nFinal Graph Result:")
print(result)
    
    
