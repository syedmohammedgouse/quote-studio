#!/bin/bash
# Publishes this folder to github.com/syedmohammedgouse/quote-studio and turns on GitHub Pages.
# Uses a Personal Access Token typed here (hidden). The token is NOT saved anywhere:
# not in git config, not in the remote URL, not in your keychain.
OWNER=syedmohammedgouse
REPO=quote-studio
SITE="https://$OWNER.github.io/$REPO/"
API=https://api.github.com
cd "$(dirname "$0")" || exit 1
pause() { read -r -p "Press Enter to close this window"; }
fail() { unset TOKEN AUTH; echo; echo "STOPPED: $1"; pause; exit 1; }
echo "== Publishing Quote Studio to github.com/$OWNER/$REPO =="
command -v git  >/dev/null || fail "git isn't installed. Run: xcode-select --install   then double-click this file again."
command -v curl >/dev/null || fail "curl not found."

echo
echo "Paste your GitHub Personal Access Token for $OWNER and press Enter."
echo "(Nothing shows while you paste. Needs: classic token with 'repo' + 'workflow' scopes,"
echo " or fine-grained with Administration, Contents, Pages and Workflows = Read & write.)"
read -r -s -p "Token: " TOKEN; echo
[ -n "$TOKEN" ] || fail "No token entered."
AUTH="Authorization: Bearer $TOKEN"
gh_api() { curl -sS -H "$AUTH" -H "Accept: application/vnd.github+json" -H "X-GitHub-Api-Version: 2022-11-28" "$@"; }

# 1. Confirm the token belongs to the right account
LOGIN=$(gh_api "$API/user" | sed -n 's/^ *"login": *"\([^"]*\)".*/\1/p' | head -1)
[ -n "$LOGIN" ] || fail "That token didn't work (GitHub rejected it)."
[ "$LOGIN" = "$OWNER" ] || fail "That token belongs to '$LOGIN', not '$OWNER'. Nothing was pushed."
echo "Token is for $LOGIN ✓"

# 2. Local git repo + commit
[ -d .git ] || git init -q -b main
git config user.name  >/dev/null || git config user.name  "Syed Mohammed Gouse"
git config user.email >/dev/null || git config user.email "$OWNER@users.noreply.github.com"
git add -A
git diff --cached --quiet || git commit -q -m "Quote Studio v0.2" || fail "git commit failed"
git branch -M main

# 3. Create the repo if it doesn't exist
CODE=$(gh_api -o /dev/null -w '%{http_code}' "$API/repos/$OWNER/$REPO")
if [ "$CODE" = "200" ]; then echo "Repo already exists ✓"
else
  CODE=$(gh_api -o /tmp/qs-create.json -w '%{http_code}' -X POST "$API/user/repos" \
    -d "{\"name\":\"$REPO\",\"private\":false,\"description\":\"Quote Studio: photography quotation maker (PWA)\"}")
  [ "$CODE" = "201" ] || { cat /tmp/qs-create.json; fail "Could not create the repo (HTTP $CODE)."; }
  echo "Created github.com/$OWNER/$REPO ✓"
fi

# 4. Push (token passed only for this one command)
git remote remove origin 2>/dev/null; git remote add origin "https://github.com/$OWNER/$REPO.git"
B64=$(printf '%s' "$OWNER:$TOKEN" | base64 | tr -d '\n')
git -c credential.helper= -c http.https://github.com/.extraheader="AUTHORIZATION: basic $B64" push -u origin main \
  || fail "Push failed. If it mentions 'workflow', the token needs the workflow scope."
unset B64
echo "Pushed ✓"

# 5. Turn on GitHub Pages (source: GitHub Actions) and run the deploy
CODE=$(gh_api -o /dev/null -w '%{http_code}' -X POST "$API/repos/$OWNER/$REPO/pages" -d '{"build_type":"workflow"}')
[ "$CODE" = "201" ] || [ "$CODE" = "409" ] || gh_api -o /dev/null -X PUT "$API/repos/$OWNER/$REPO/pages" -d '{"build_type":"workflow"}'
echo "GitHub Pages on ✓"
sleep 4
gh_api -o /dev/null -X POST "$API/repos/$OWNER/$REPO/actions/workflows/pages.yml/dispatches" -d '{"ref":"main"}' && echo "Deploy started ✓"
unset TOKEN AUTH
echo
echo "Done! In 1–2 minutes your app will be live at:"
echo "   $SITE"
open "https://github.com/$OWNER/$REPO/actions"
pause
