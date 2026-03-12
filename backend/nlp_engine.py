import re
import logging

logging.basicConfig(level=logging.INFO)

def extract_entities(text):
    entities = {}
    lower_text = text.lower()
    
    # Custom fallback regex for important healthcare entities
    if "Member ID" not in entities:
        # Find 5-10 digit numbers for typical Member IDs
        match = re.search(r'\b\d{5,10}\b', text)
        if match:
            entities["Member ID"] = match.group(0)
            
    # Extract potential procedure codes (e.g., CPT codes - 5 digits or alphanumeric)
    cpt_match = re.search(r'\b([A-Z0-9]{5})\b', text)
    if cpt_match and cpt_match.group(0) not in entities.values():
        entities["Procedure Code"] = cpt_match.group(0)

    # Some heuristic patient names for prototype
    name_match = re.search(r'(?:for|patient(?: name is)?|name is) ([A-Z][a-z]+ [A-Z][a-z]+)', text)
    if name_match:
        entities["Patient Name"] = name_match.group(1)

    # Extract conditions/symptoms
    conditions = ["cold", "flu", "fever", "cough", "diabetes", "hypertension", "pain", "infection"]
    for cond in conditions:
        if cond in lower_text:
            entities["Condition"] = cond.title()
            break

    return entities

def determine_intent_and_response(text, entities):
    lower_text = text.lower()
    
    # Use keyword heuristic matching for healthcare intents
    if any(k in lower_text for k in ["hello", "hi", "hey"]):
        return "GeneralGreeting", "Hello! I am your Humana Provider Assistant. I can help you with eligibility checks, coverage details, or claim statuses via voice."
        
    elif any(k in lower_text for k in ["hello", "hi", "hey"]):
        return "GeneralGreeting", "Hello! I am your Humana Provider Assistant. I can help you with eligibility checks, coverage details, or claim statuses via voice."

    elif any(k in lower_text for k in ["eligibility", "eligible", "active"]):
        if "Patient Name" in entities or "Member ID" in entities:
            return "EligibilityCheck", f"Checking Humana eligibility for patient {entities.get('Patient Name', '')} (ID: {entities.get('Member ID', 'Unknown')}). Records indicate active coverage."
        return "EligibilityCheck", "I understand you want to check eligibility. Could you please provide the patient's name or Member ID?"
        
    elif any(k in lower_text for k in ["claim", "status", "payment"]):
        if "Member ID" in entities:
            return "ClaimStatus", f"Looking up the latest claim status for Member ID {entities['Member ID']}. The claim was processed and approved."
        return "ClaimStatus", "Looking up the claim status. Please provide the patient's Member ID."
        
    elif any(k in lower_text for k in ["coverage", "covered", "benefits"]):
        msg = f"Pulling up coverage details."
        if "Procedure Code" in entities:
            msg += f" Procedure {entities['Procedure Code']} is covered with prior authorization."
        if "Condition" in entities:
            msg += f" Treatments relating to {entities['Condition']} are covered under standard medical benefits."
        return "CoverageDetails", msg
        
    elif "Condition" in entities:
        return "MedicalInquiry", f"I see you are inquiring about a patient with {entities['Condition']}. As an insurance assistant, I can check their coverage or eligibility if you provide a Humana Member ID."

    else:
        return "Unknown", "I didn't quite catch that intent. I am an insurance assistant for Providers - try asking about a patient's eligibility, coverage, or claim status."

def process_text(text: str):
    # Process text using regex/heuristic pipeline
    entities = extract_entities(text)
    
    # Determine the intent of the query and draft a system response
    intent, response = determine_intent_and_response(text, entities)
    
    return {
        "text": text,
        "intent": intent,
        "entities": entities,
        "system_response": response
    }
