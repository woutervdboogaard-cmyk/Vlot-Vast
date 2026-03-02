# Vlot & Vast (MVP) — PWA

Dit is een simpele MVP (zonder backend) voor:
- Getallen 0–10 (cijfer / stippen / dobbelsteen / dieren)
- Letters a–z (herkennen + schrijven over een lichte letter)
- Profielen (meerdere kinderen)
- Stickers als beloning (met specials)
- Spraak via browser TTS
- Offline via service worker

## Lokaal draaien (Windows)
1. Download of clone de map.
2. Open de map in VS Code.
3. Start een simpele webserver, bv:
   - VS Code extension “Live Server” **of**
   - Python: `python -m http.server 8000`
4. Open: `http://localhost:8000`

## GitHub Pages (gratis hosting)
1. Maak een GitHub repo aan (bv. `vlot-en-vast`).
2. Upload alle bestanden uit deze map naar de root van de repo.
3. Ga naar **Settings → Pages**
   - Source: **Deploy from a branch**
   - Branch: **main** / **root**
4. Na deploy krijg je een URL, bv. `https://<jouwnaam>.github.io/vlot-en-vast/`

## Installeren als “app”
- iPad/iPhone: open in Safari → Deel → **Zet op beginscherm**
- Windows: open in Edge/Chrome → menu → **App installeren** (als aangeboden)

## Ouderhoek
- Standaard pincode: `1234`
- Instellingen: rondes per sessie, sticker-regel, profielen.

> Dit is een MVP: volgende stap is fijnere adaptiviteit per subvaardigheid, en groei naar 0–20/0–100 + lezen (woordjes).
