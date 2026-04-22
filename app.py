from flask import Flask, request, jsonify
from flask_cors import CORS
import random

app = Flask(__name__)
# Enable CORS so the local frontend can communicate with this API
CORS(app)

# ---------------------------------------------------------
# ML MODEL MOCK SETUP (TF-IDF + Logistic Regression Simulation)
# ---------------------------------------------------------
# In a real-world scenario, you would do:
# import joblib
# model = joblib.load('fake_news_model.pkl')
# vectorizer = joblib.load('tfidf_vectorizer.pkl')

class FakeNewsModelMock:
    def __init__(self):
        # Specific keywords that our "model" heavily weights towards Fake News
        self.fake_keywords = ['shocking', 'viral', 'fake', 'miracle', 'secret', 'conspiracy', 'you won\'t believe', 'urgent', 'destroy']
        
        # Keywords that slant towards real
        self.real_keywords = ['reported', 'according to', 'researchers', 'stated', 'announced', 'study', 'official']

    def predict_proba(self, text):
        """
        Simulate a Logistic Regression predict_proba output.
        Returns probability of [Real, Fake]
        """
        text_lower = text.lower()
        
        fake_score = 0
        real_score = 0
        
        for kw in self.fake_keywords:
            if kw in text_lower:
                fake_score += 15
                
        for kw in self.real_keywords:
            if kw in text_lower:
                real_score += 10
                
        # Length heuristic: extremely short or extremely long all-caps text is sketchy
        if text.isupper():
            fake_score += 20
            
        base_fake_prob = 25 # Base assumption 25% chance of fake
        base_fake_prob += fake_score
        base_fake_prob -= real_score
        
        # Bound between 1% and 99%
        fake_prob = max(1, min(99, base_fake_prob))
        
        # Add some random noise to simulate model variance
        noise = random.randint(-4, 4)
        fake_prob = max(1, min(99, fake_prob + noise))
        
        return [100 - fake_prob, fake_prob]

model = FakeNewsModelMock()

@app.route('/api/analyze', methods=['POST'])
def analyze_news():
    """
    Endpoint to receive news text/URL and return Fake/Real prediction.
    """
    data = request.get_json()
    
    if not data or ('text' not in data and 'url' not in data):
        return jsonify({"error": "No text or url provided."}), 400
        
    # In a full app, if 'url' is provided, we would use requests + BeautifulSoup to scrape it.
    text_content = data.get('text', '')
    url_content = data.get('url', '')
    
    # Merge inputs for analyzing
    analysis_text = text_content + " " + url_content
    
    probabilities = model.predict_proba(analysis_text)
    real_prob = probabilities[0]
    fake_prob = probabilities[1]
    
    is_fake = fake_prob > 50
    confidence = max(real_prob, fake_prob)
    
    result = {
        "prediction": "Fake" if is_fake else "Real",
        "confidenceScore": confidence,
        "isFake": is_fake,
        "factors": []
    }
    
    # Populate UI readable factors based on score
    if is_fake:
        result["factors"].append({"type": "negative", "text": "Sensationalist Tone Detected", "icon": "ph-warning"})
        result["factors"].append({"type": "negative", "text": "Lack of verified citations", "icon": "ph-x-circle"})
        if fake_prob > 80:
            result["factors"].append({"type": "negative", "text": "High Emotional Language", "icon": "ph-trend-down"})
    else:
        result["factors"].append({"type": "positive", "text": "Objective Reporting Tone", "icon": "ph-check-circle"})
        result["factors"].append({"type": "positive", "text": "Structured Format", "icon": "ph-files"})
        if real_prob > 80:
            result["factors"].append({"type": "positive", "text": "Verified Source Patterns", "icon": "ph-shield-check"})
            
    return jsonify(result)

@app.route('/api/stats', methods=['GET'])
def get_stats():
    """Returns mock dashboard statistics"""
    return jsonify({
        "totalAnalyzed": 14205,
        "fakeDetected": 4193,
        "verifiedReal": 10012,
        "dailyTrends": {
            "labels": ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            "real": [120, 190, 150, 220, 180, 250, 310],
            "fake": [60, 80, 120, 90, 150, 110, 140]
        }
    })

if __name__ == '__main__':
    # Run API on port 5000
    app.run(debug=True, host='0.0.0.0', port=5000)
