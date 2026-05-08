import os
import json
from flask import Flask, request, jsonify
from flask_cors import CORS
import google.generativeai as genai
from PIL import Image
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

genai.configure(api_key=os.environ["GEMINI_API_KEY"])
model = genai.GenerativeModel('gemini-2.5-flash')

@app.route('/api/analyze', methods=['POST'])
def analyze_panel():
    # Notice we use 'getlist' now to accept multiple files
    files = request.files.getlist('images')
    
    if not files or files[0].filename == '':
        return jsonify({'error': 'No selected files'}), 400

    # The upgraded prompt with the new data requirements
    prompt = """
    You are an expert solar panel technician. Analyze this image of a solar panel. 
    Identify visible faults like dust, bird droppings, physical cracks, or shading. 
    If the panel looks completely clean and healthy, state that.
    
    Return your response STRICTLY as a JSON object with this exact structure:
    {
        "Fault_Detected": "Name of the fault or 'None'",
        "Severity": "Low, Medium, High, or 'None'",
        "Confidence_Percentage": "Your confidence level (e.g., '95%')",
        "Efficiency_Loss_Estimate": "Estimated power loss percentage (e.g., '5-10%')",
        "Repair_Cost_Estimate": "Rough cost estimate or action needed (e.g., '$0 - DIY Cleaning' or '$200 - Panel Replacement')",
        "Maintenance_Suggestion": "Short, step-by-step advice on how to fix it"
    }
    """

    results = []

    try:
        # Loop through every image the user uploaded
        for file in files:
            img = Image.open(file.stream)
            
            response = model.generate_content(
                [prompt, img],
                generation_config={"response_mime_type": "application/json"}
            )
            
            # Convert the AI's string response into a real JSON object and add the filename
            analysis = json.loads(response.text)
            analysis['filename'] = file.filename
            results.append(analysis)
            
        # Send the whole array of results back to React
        return jsonify(results), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)