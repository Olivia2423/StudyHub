# Instructions for Merging Branches

This guide will help you merge `main`, `file-sharing-feature`, and `calendar-feature-v2` branches into a single branch.

## Prerequisites

You need to authenticate with GitHub. You have two options:

### Option 1: Use SSH (Recommended)
If you have SSH keys set up with GitHub:
```bash
git remote set-url origin git@github.com:CAPSTONE-2025/Group_06.git
```

### Option 2: Use Personal Access Token
1. Go to GitHub Settings → Developer settings → Personal access tokens
2. Create a token with `repo` permissions
3. When prompted for password, use the token instead

## Method 1: Using the Automated Script

After authenticating, simply run:
```bash
./merge-branches.sh
```

## Method 2: Manual Commands

If you prefer to run commands manually:

### Step 1: Fetch all branches
```bash
git fetch --all --prune
```

### Step 2: Check available branches
```bash
git branch -r
```

### Step 3: Create a new branch from main
```bash
git checkout -b merged-features origin/main
```

### Step 4: Merge file-sharing-feature
```bash
git merge origin/file-sharing-feature --no-edit
```

### Step 5: Merge calendar-feature-v2 (or calendar-fwature-v2 if that's the actual name)
```bash
# Try calendar-feature-v2 first
git merge origin/calendar-feature-v2 --no-edit

# OR if the branch is named calendar-fwature-v2
git merge origin/calendar-fwature-v2 --no-edit
```

### Step 6: Push the merged branch (optional)
```bash
git push -u origin merged-features
```

## Handling Merge Conflicts

If you encounter merge conflicts:

1. Check which files have conflicts:
   ```bash
   git status
   ```

2. Open the conflicted files and resolve them manually

3. After resolving conflicts:
   ```bash
   git add .
   git commit -m "Resolved merge conflicts"
   ```

4. Continue with the next merge

## Verify the Merge

To see the merge history:
```bash
git log --oneline --graph --all
```

To see what branch you're on:
```bash
git branch
```

