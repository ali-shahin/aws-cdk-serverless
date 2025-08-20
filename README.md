# AWS CDK Serverless Monorepo (TypeScript)

A minimal, production-ready starter for a serverless app in a **monorepo** using the **AWS CDK v2**.

## What you get

- CDK app (`infra/`) that deploys:
  - API Gateway (REST) + Lambda (Node.js 22) backed by DynamoDB
  - Least-privilege IAM grants
- Lambda services under `services/`:
  - `api` — HTTP handlers (GET /health, POST /items)
- GitHub Actions CI/CD workflow using AWS OIDC (no long-lived keys) (TBI)
- NPM workspaces for easy builds (TBI)

## Quickstart

```bash
# 1) Install CDK and deps
npm i -g aws-cdk
npm i

# 2) Bootstrap your AWS environment (only once per account/region)
cd infra
cdk bootstrap

# 3) Synthesize & deploy to 'dev' (default)
cdk synth -c stage=dev
cdk deploy -c stage=dev
```

### Useful commands

```bash
# At repo root
cd infra && cdk diff     # see infra changes
cd infra && cdk destroy  # tear down
```

### Context variables

- `stage` (default: `dev`): used to suffix stack names and tag resources.

### GitHub Actions

Set up a deploy role with OIDC (assume-role) and put its ARN into the workflow at `.github/workflows/deploy.yml`.
Then push to `main` to auto-deploy `dev`. Adjust as needed for multiple stages.
