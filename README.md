# cloudflare-workers-ip

Requester's public IP address via Cloudflare Workers.

## Endpoints

| Path          | Method | Description                     |
|---------------|--------|---------------------------------|
| `/`           | `GET`  | Returns client IP as plain text |
| `/robots.txt` | `GET`  | Disallows all crawlers          |

All other paths return `404 Not Found`. Non-GET methods return `405 Method Not Allowed`.

## Deployment

### Manual

```bash
npm run deploy
```

### CI/CD (Gitea Actions)

Push to `main` branch triggers automatic deployment via `.gitea/workflows/deploy.yaml`.

Required secret in Gitea repository settings (Settings > Actions > Secrets):

- `CLOUDFLARE_ACCOUNT_ID` 
- `CLOUDFLARE_API_TOKEN` ─ Cloudflare API Token with `Workers Scripts:Edit` permission
