# Kabmeet video server: IT checklist
Kabale AI Club / IndabaX. One page. Tick each box as you go.

## 1. What this is
Kabmeet needs a free video server called **LiveKit** that runs in the background. Students never leave Kabmeet; it carries their video quietly. Without it, camera, microphone and screen share cannot work.

## 2. What we need from IT
- [ ] **A machine**: Linux with Docker and Docker Compose (the tools that run LiveKit), a public IP address, always on. About 2 CPU cores and 2 GB RAM for club-sized sessions; 4 cores and 200 Mbps of upload for 100 viewers.
- [ ] **Two DNS names** (web addresses): `video.<domain>` and `turn.<domain>`. They may point at the same machine.
- [ ] **A TLS certificate** (the padlock for https) for both names. Let's Encrypt is free.
- [ ] **The firewall ports** in the table below.
- [ ] **A contact** for questions: ______________________

## 3. Ports to open
| Port | Protocol | Use |
|---|---|---|
| 443 | TCP | https and `wss://` to the proxy (step 4) |
| 7880 | TCP | Signalling (call set-up), behind the proxy |
| 7881 | TCP | Media when UDP is blocked |
| 7882 | UDP | Media (the video itself) |
| 3478 | UDP | TURN (relay for strict networks) |
| 5349 | TCP | TURN over TLS (passes most firewalls) |

## 4. Install steps
1. Make a key pair (the password between Kabmeet and LiveKit). Copy both lines it prints:
```
docker run --rm livekit/livekit-server generate-keys
```
2. Edit `infra/livekit/livekit.yaml`: under `keys:` replace the `REPLACE_API_KEY` line with `<key>: <secret>`; set `turn: domain:` to your TURN name. In `infra/livekit/docker-compose.yml` change `turn.example.ac.ug` to the same name.
3. Start LiveKit (image `livekit/livekit-server:v1.9.4`):
```
docker compose -f infra/livekit/docker-compose.yml up -d
```
4. Put https in front of port 7880. Caddy (gets its own certificate):
```
video.kab.ac.ug {
    reverse_proxy 127.0.0.1:7880
}
```
Or Nginx (the Upgrade lines are needed for websockets):
```
server {
  listen 443 ssl;  server_name video.kab.ac.ug;
  ssl_certificate     /path/to/fullchain.pem;
  ssl_certificate_key /path/to/privkey.pem;
  location / {
    proxy_pass http://127.0.0.1:7880;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
  }
}
```

<!-- full-width -->
## 5. Three values to send back to Brian
| Name in `.env` | Example | What it is |
|---|---|---|
| `LIVEKIT_URL` | `wss://video.kab.ac.ug` | Address browsers use |
| `LIVEKIT_API_KEY` | the key from step 1 | Public half of the pair |
| `LIVEKIT_API_SECRET` | the secret from step 1 (long random text) | **Keep private**: hand it over in person or by a password manager, never in a group chat |

## 6. How to test
- [ ] On the Kabmeet machine run `npm run check:video`. Expected last line: `Video is ready`.
- [ ] Open a session as host and turn the camera on. Expected: your own picture appears.
- [ ] Join from a phone on mobile data (not campus Wi-Fi). Expected: you see and hear the host.
- [ ] Join from campus Wi-Fi. Expected: the same.

## 7. If it fails
| What you see | Likely cause | Fix |
|---|---|---|
| "Video is not configured on this server" | Values empty, or no restart | Fill `.env`, restart Kabmeet |
| No permission box for camera or mic | Page on `http://`, or iframe lacks `allow` | Use https; add `allow="camera; microphone; display-capture"` |
| Black tile, only on campus | UDP and unusual ports blocked | Open the ports in section 3; test 5349 |
| Works for host, not for others | Members need the host's approval | Host approves the raised hand |
| `check:video` cannot reach LiveKit | Proxy or container down, or wrong DNS | Check `docker ps`, the proxy, the DNS name |

## 8. Sign-off
Name: ____________________  Date: ____________  Address used: wss://____________________
