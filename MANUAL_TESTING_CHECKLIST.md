# Manual testing checklist

Automated tests (`backend/tests/`) cover auth logic and the adaptive engine in
isolation. The items below need a human, a webcam, and a running full stack.

## Setup
- [ ] MongoDB is running and reachable at MONGODB_URI
- [ ] `python scripts/setup_database.py` ran without errors
- [ ] `python scripts/seed_database.py` ran without errors
- [ ] Backend starts: `uvicorn app.main:app --reload` (check http://localhost:8000/api/health)
- [ ] Frontend starts: `npm run dev` (check http://localhost:5173)

## Auth
- [ ] Register a new user -> redirected to login
- [ ] Register with a duplicate email -> clear error, no crash
- [ ] Register with mismatched passwords -> clear error
- [ ] Log in with correct credentials -> lands on user dashboard
- [ ] Log in with wrong password -> clear error, not "success"
- [ ] Register + log in as admin -> lands on admin dashboard
- [ ] A logged-in user (not admin) manually visiting /admin/dashboard is redirected away

## Origami flow
- [ ] Dashboard shows Easy / Medium / Hard cards
- [ ] Clicking Easy shows Tulip (from seed data)
- [ ] Clicking an origami shows its introduction page, NOT the learning page directly
- [ ] Webcam does NOT activate on the introduction page
- [ ] Clicking "Start learning" creates a session and opens the camera setup screen

## Webcam / AI session
- [ ] Camera permission prompt appears; denying it shows a clear message, not a crash
- [ ] After granting permission, live video preview appears
- [ ] Clicking "I'm ready" opens the two-panel learning page (instructional video left, webcam right)
- [ ] Hand status updates in near-real-time when you move your hands in/out of frame
- [ ] If no trained MobileNetV2 model is present, the fold status honestly shows
      "Model not trained" -- not a fake prediction
- [ ] If DeepFace can't find a face, engagement shows "No face detected" -- not a guess
- [ ] "Repeat step" reduces the reported message/speed appropriately
- [ ] "Next step" advances the step counter
- [ ] Completing the final step redirects to the final report page, not shown mid-session
- [ ] Final report shows real numbers pulled from this session (attempts, accuracy, time)
- [ ] "Exit session" returns to the dashboard without crashing

## Admin
- [ ] Admin overview shows real counts (0s if no data yet -- not fake numbers)
- [ ] Learning & AI analytics honestly reports "not evaluated" if evaluate_model.py hasn't been run

## Error handling
- [ ] Stopping the backend mid-session shows a clear error in the UI, not a silent freeze
- [ ] Stopping MongoDB and restarting the backend fails loudly at startup (check terminal), not silently
