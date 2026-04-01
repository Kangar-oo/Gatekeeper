# Smart Attendance Gatekeeper 🤖🏫

An advanced facial recognition and GPS-verified attendance system built for modern university environments. 

By replacing slow rollcalls with an instantaneous AI photo scan, this system allows Professors to photograph an entire classroom to mark thousands of students "Present" mathematically via facial geometry.

## 🚀 Key Features

*   **Real-time Facial Recognition:** Integrates `DeepFace` via OpenCV to dissect faces into 128-dimensional coordinate embeddings for high-accuracy recognition against a cloud database.
*   **Spoof-Proof Geofencing:** Employs physical hardware satellite GPS queries (`expo-location`) to restrict "Scanning" strictly to a 50-meter perimeter of the actively locked classroom location.
*   **Cloud Hosted:** All student data, attendance logs, and high-density math vectors are stored and queried live using **MongoDB Atlas**.
*   **Dual Dashboard Logic:** Separated login contexts for Administrative capabilities (GPS Locking & Student Enrollment) and Professor capabilities (Room Scanning).

## 💻 Technology Stack

*   **Frontend Mobile Application:** React Native, Expo, TypeScript, Axios
*   **Backend Mathematical API:** Python 3, FastAPI, Motor (Async MongoDB), OpenCV, DeepFace
*   **Database Engine:** MongoDB Atlas NoSQL Cluster

## 🛠 Installation & Running Locally

### 1. The Python Backend Server
1. Navigate into the `backend` folder: `cd backend`
2. Activate your Virtual Environment: `.\.venv\Scripts\activate` (Windows)
3. Install dependencies: `pip install -r requirements.txt` *(Ensure Deepface, FastAPI, Motor, and Uvicorn are installed)*
4. Run the API Engine:
   ```bash
   uvicorn main:app --host 0.0.0.0 --port 8000 --reload
   ```

### 2. The React Native Mobile App
1. Open a new terminal and navigate to the Frontend: `cd mobile-app`
2. Install npm packages: `npm install`
3. Launch the Expo bundler:
   ```bash
   npx expo start
   ```
4. Update `services/api.ts` to natively mirror your PC's IP address if utilizing a mobile hotspot.

## 🔥 Presentation Workflow

1. **Admin Deployment:** Open the app and log in as the Admin. Drop a Live GPS pin inside the physical room using the **"Lock Current Location"** satellite trigger.
2. **Student Enrollment:** Use the Admin Dashboard to capture a single photo of a student. The backend mathematically models the face and pushes the `128-d` representation to MongoDB permanently.
3. **Execution:** Log into the Professor Dashboard. Ensure you are inside the strict 50-meter GPS bubble. Hit **SCAN ROOM NOW** toward the crowd, and verify the resulting matches against the AI!
