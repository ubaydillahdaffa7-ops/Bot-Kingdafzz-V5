DAFZZ-BOT - BUILD PACKAGE FOR GOOGLE CLOUD SHELL

1. Upload this ZIP into Cloud Shell (More > Upload file).
2. In Cloud Shell terminal run:
   mkdir -p ~/dafzz-bot && unzip -o ~/DAFZZ-BOT-CLOUDSHELL.zip -d ~/dafzz-bot
   cd ~/dafzz-bot
3. Build image (replace YOUR_DOCKERHUB_USERNAME):
   docker build -t YOUR_DOCKERHUB_USERNAME/dafzz-bot:5.5.1 .
4. Sign in to Docker Hub:
   docker login -u YOUR_DOCKERHUB_USERNAME
   Enter password/token only in the terminal prompt, never in chat.
5. Push image:
   docker push YOUR_DOCKERHUB_USERNAME/dafzz-bot:5.5.1
6. In Render choose New > Web Service > Existing Image and enter:
   docker.io/YOUR_DOCKERHUB_USERNAME/dafzz-bot:5.5.1

Render environment:
- Set PORT=10000 if app expects it; Render injects PORT automatically for web services.
- Configure Supabase URL and publishable/anon key only after confirming the exact env names used by the source.
- Never put Supabase service_role key in frontend code or public repository.
- Persistent bot session/database files need a persistent disk or external storage; container filesystem can be ephemeral.

IMPORTANT:
- This package creates a Docker image, it does not deploy automatically.
- Check build logs. If npm ci or native modules fail, stop and share the exact error.
- Before production, verify startup command, HTTP health route, session persistence, and Supabase integration.
