from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
import os

# ===== CONFIGURATION =====
app = Flask(__name__)
CORS(app)

# Set API keys in environment variables
GEMINI_API_KEY = os.getenv("AIzaSyDp6llNoG2P3J6pjln66-PS3GR-y31HDv0")  # Get from Google AI Studio
MURF_API_KEY = os.getenv("ap2_25e04039-225a-4386-b947-917e55407948")      # Get from Murf.ai

# Gemini API endpoint
GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1/models/gemini-1.5-pro:generateContent"

# Murf API endpoint
MURF_API_URL = "https://api.murf.ai/v1/speech"


# ===== HELPER: Choose system prompt based on expert =====
EXPERT_PROMPTS = {
    "finance": "You are a highly experienced financial advisor. Provide clear and actionable financial advice.",
    "legal": "You are a highly skilled legal expert. Provide reliable legal guidance in simple terms.",
    "healthcare": "You are a certified healthcare professional. Give safe and accurate medical information."
}


def query_gemini(expert_type, user_query):
    """Send query to Gemini with expert context."""
    headers = {"Content-Type": "application/json"}
    params = {"key": GEMINI_API_KEY}
    
    system_prompt = EXPERT_PROMPTS.get(expert_type, "You are an AI assistant.")
    
    data = {
        "contents": [{
            "parts": [
                {"text": f"{system_prompt}\nUser Question: {user_query}"}
            ]
        }]
    }
    
    response = requests.post(GEMINI_API_URL, headers=headers, params=params, json=data)
    response.raise_for_status()
    result = response.json()
    
    return result['candidates'][0]['content']['parts'][0]['text']


def text_to_speech_murf(answer_text):
    """Convert text to speech using Murf API."""
    headers = {
        "Authorization": f"Bearer {MURF_API_KEY}",
        "Content-Type": "application/json"
    }
    
    payload = {
        "voiceId": "en-US-Wavenet-D",  # Change voice as needed
        "text": answer_text,
        "format": "MP3",
        "sampleRate": "44100"
    }
    
    response = requests.post(MURF_API_URL, headers=headers, json=payload)
    response.raise_for_status()
    audio_data = response.json()
    
    # Murf returns a URL to the generated audio
    return audio_data.get("audioUrl")


# ===== ROUTE =====
@app.route("/start-session", methods=["POST"])
def start_session():
    data = request.get_json()
    expert_type = data.get("expert_type")
    query = data.get("query")

    if not expert_type or not query:
        return jsonify({"error": "Missing expert_type or query"}), 400

    try:
        # Get Gemini answer
        answer = query_gemini(expert_type, query)

        # Convert answer to speech
        audio_url = text_to_speech_murf(answer)

        return jsonify({
            "answer": answer,
            "audio_url": audio_url
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ===== START SERVER =====
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
