# PRism — Agentic AI-Powered Business Impact Analysis for Pull Requests

> **Currently in development** — PRism is an ongoing project, with new features and optimizations being actively implemented.

**PRism** is an agentic AI-powered Pull Request analysis platform designed to go beyond traditional code reviews by understanding the **business implications of software changes**.

Rather than focusing solely on identifying bugs and security vulnerabilities, PRism analyzes Pull Requests from multiple business perspectives, helping teams understand how code changes could affect business objectives, customer experience, operational stability, and product requirements.

The name **PRism** comes from the idea of examining a Pull Request through multiple perspectives, where specialized AI agents analyze different dimensions of its potential impact before generating a consolidated business impact report.

## Key Features

PRism aims to provide five dimensions of business-oriented Pull Request analysis:

### 1. Business Impact Assessment
Evaluates how changes introduced in a Pull Request could affect different business functions, workflows, and objectives.

### 2. Customer Experience Impact
Analyzes potential effects of software changes on customer journeys, usability, and overall user experience.

### 3. Business Requirement Alignment
Evaluates whether the implementation aligns with the intended business requirements, feature descriptions, and acceptance criteria.

### 4. Business Risk Assessment
Identifies potential financial, operational, and customer-related risks associated with introducing software changes.

### 5. Business Priority Assessment
Assesses the relative importance of Pull Requests based on business impact, customer implications, and operational criticality to help teams prioritize reviews.

## Agentic AI Workflow

The core of PRism is an agentic AI workflow built using **LangGraph and LangChain**.

Instead of relying on a single LLM call, the analysis process is divided into multiple specialized agents. Each agent focuses on a particular business perspective, analyzes the available context, and contributes its findings to a shared state.

The agents collaborate through an orchestrated workflow to produce a consolidated analysis rather than isolated AI-generated responses.

## RAG-Based Contextual Understanding

PRism uses **Retrieval-Augmented Generation (RAG)** to provide its AI agents with relevant repository and business context.

The system retrieves relevant code, dependencies, PR descriptions, linked issues, requirements, and available project documentation to understand the purpose and context of a software change.

This allows the agents to go beyond analyzing the PR diff and evaluate its potential implications within the broader context of the project.

## GitHub OAuth Integration

PRism integrates with GitHub using **OAuth authorization**, allowing users to securely authenticate and grant the application access to the repositories they want to analyze.

This enables PRism to retrieve Pull Request information and relevant repository context for its analysis workflow.

## MERN Stack Web Application

Alongside the Python-based AI system, PRism is being developed as a full-stack web application using the **MERN stack — MongoDB, Express.js, React, and Node.js**.

The web application serves as the interface through which users interact with PRism, initiate Pull Request analyses, and access consolidated business impact reports.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| AI Orchestration | LangGraph, LangChain |
| AI Backend | Python, FastAPI |
| RAG | ChromaDB |
| Authentication | GitHub OAuth |
| Analysis | Specialized AI agents and repository analysis tools |

## Objective

The overall goal of PRism is to bridge the gap between software development and business decision-making by translating technical changes into meaningful business insights.

PRism aims to help developers, product managers, and engineering teams better understand the implications of Pull Requests and make more informed decisions before merging changes.

**The envisioned workflow:**

**GitHub → Repository & Business Context → RAG → Agentic AI Workflow → Multi-Perspective Business Analysis → Consolidated Impact Report**

---

> PRism is currently under active development. Its business analysis capabilities and full-stack application are being implemented incrementally.
