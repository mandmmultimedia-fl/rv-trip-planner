# Google Cloud Setup Guide for RV Trip Planner

## Current Status
✅ **Google Cloud APIs Installed**: Text-to-Speech, Translation, Natural Language, Vision, Storage  
✅ **API Endpoints Created**: Complete TTS system with RV Harvey optimization  
✅ **Hybrid Voice System**: Google Cloud TTS primary, browser fallback  
⚠️ **Credentials Needed**: Google Cloud service account required for activation  

## Quick Setup (5 minutes)

### Step 1: Create Google Cloud Project
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing project
3. Note your Project ID

### Step 2: Enable Required APIs
Enable these APIs in your Google Cloud Console:
- **Text-to-Speech API** (for RV Harvey voice)
- **Translation API** (for multi-language support)
- **Natural Language API** (for enhanced AI understanding)
- **Vision API** (for image analysis features)
- **Maps Platform APIs** (for enhanced location services)

### Step 3: Create Service Account
1. Go to "IAM & Admin" → "Service Accounts"
2. Click "Create Service Account"
3. Name: `rv-planner-service`
4. Grant these roles:
   - Cloud Text-to-Speech User
   - Cloud Translation API User
   - Cloud Natural Language API User
   - Vision API User
   - Storage Object User

### Step 4: Download Credentials
1. Click on your service account
2. Go to "Keys" tab
3. Click "Add Key" → "Create New Key"
4. Choose JSON format
5. Download the JSON file

### Step 5: Add to Replit (2 options)

**Option A: Environment Variable**
1. In Replit, go to "Secrets" tab
2. Add new secret:
   - Key: `GOOGLE_APPLICATION_CREDENTIALS_JSON`
   - Value: Paste the entire contents of your JSON file

**Option B: File Upload**
1. Upload JSON file to your Replit project
2. In Secrets, add:
   - Key: `GOOGLE_APPLICATION_CREDENTIALS`
   - Value: `/path/to/your-service-account.json`

## Immediate Benefits After Setup

### 🎙️ Enhanced RV Harvey Voice
- Professional Neural2-D voice (Clark Griswold-like)
- Natural enthusiasm and pacing
- Better pronunciation of RV terms
- SSML formatting for proper emphasis

### 🌍 Multi-Language Support
- Translate campground reviews and descriptions
- Multi-language RV Harvey conversations
- Support for Canadian and Mexican travel

### 🧠 Enhanced AI Understanding
- Better sentiment analysis of reviews
- Entity extraction from trip descriptions
- Content classification for activities

### 📸 Image Analysis Features
- Campground photo analysis
- RV setup documentation
- Road condition assessment
- Landmark recognition

### 📍 Enhanced Location Services
- Improved geocoding accuracy
- Better place search results
- Enhanced route planning

## Cost Estimation
- **Text-to-Speech**: ~$5-20/month for typical usage
- **Translation**: ~$2-10/month for occasional use
- **Natural Language**: ~$5-15/month for AI features
- **Vision**: ~$5-15/month for image analysis
- **Total**: ~$17-60/month for comprehensive features

## Testing the Integration
Once credentials are added:
1. Restart your Replit application
2. Test RV Harvey's voice - should sound much more natural
3. Check console logs for "Google Cloud clients initialized successfully"
4. Visit `/api/tts/status` to confirm TTS is available

## Troubleshooting
- **403 Errors**: Check API is enabled in Google Cloud Console
- **Authentication Issues**: Verify JSON credentials are correctly formatted
- **Billing**: Ensure billing is enabled on your Google Cloud project
- **Rate Limits**: Google Cloud has generous free tiers for development

## Future Enhancements Ready
Once basic setup is complete, we can easily add:
- Google Calendar integration for trip scheduling
- Google Drive backup for trip data
- Real-time collaboration via Firestore
- Advanced image processing for campground analysis
- Custom voice training for even better RV Harvey experience