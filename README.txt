SECURE ONLINE EXAM SYSTEM — SIMPLE LOCAL MODE

RUN
1. Open this folder in VS Code.
2. Install the VS Code Live Server extension.
3. Right-click index.html and choose Open with Live Server.

LOGIN
Admin email: admin@exam.local
Admin password: Admin@12345
Student username: user
Student password: 1234

Admin can add/edit/delete exams and approve results. Students can start saved exams and view published results.

DATA AND IMPORTANT LIMITATIONS
This no-Supabase version stores data in the browser's localStorage. It is a simple local demo database, not a secure server database. Data is available only in the same browser profile on the same device. Students opening a GitHub Pages copy on their own devices will NOT see exams or results saved in your browser. GitHub Pages cannot run a private database or enforce real admin security. The credentials and browser data can be inspected or changed by a technically capable visitor. Do not use this version for real or sensitive examinations.

To share exams/results across devices with real security, a backend server and server-side database are required.
