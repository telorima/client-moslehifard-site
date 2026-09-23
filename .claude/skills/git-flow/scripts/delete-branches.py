#!/usr/bin/env python3
"""delete-branches.py - pick branches from a checklist and delete them.

    delete-branches.py                 interactive checklist
    delete-branches.py --merged        preselect everything already in main
    delete-branches.py --all           preselect everything
    delete-branches.py --dry-run       print what would be deleted, delete nothing
    delete-branches.py -y --merged     no questions: delete every merged branch
    delete-branches.py --remote        also delete the selected branches on the remote
    delete-branches.py --no-remote     never touch the remote
    delete-branches.py --against dev   judge merged/unmerged against another ref

Keys: up/down or j/k move, space toggles, a toggles all, m selects the merged
ones, enter confirms, q aborts.

Only the standard library is used, so this runs on any machine with python3 and
git - no pip install, no stack of its own.
"""
import os
import subprocess
import sys
import termios
import tty

# realpath, not abspath: install-branch-tools.sh symlinks this onto PATH
HERE = os.path.dirname(os.path.realpath(__file__))
STATUS = os.path.join(HERE, "branch-status.sh")

RED, GRN, YEL, BLU, DIM, BOLD, REV, OFF = (
    "\033[31m", "\033[32m", "\033[33m", "\033[34m",
    "\033[2m", "\033[1m", "\033[7m", "\033[0m",
)


def plain(s):
    return s


def git(*args, check=True, capture=True):
    r = subprocess.run(["git", *args], text=True,
                       capture_output=capture)
    if check and r.returncode != 0:
        sys.stderr.write((r.stderr or "").strip() + "\n")
        sys.exit(f"delete-branches: git {' '.join(args)} failed")
    return (r.stdout or "").strip(), r.returncode


class Branch:
    def __init__(self, row):
        f = row.split("\t")
        f += ["-"] * (9 - len(f))
        (self.name, self.state, self.ahead, self.behind,
         self.remote, cur, self.when, self.author, self.subject) = f[:9]
        self.current = cur == "*"
        self.selected = False

    @property
    def finished(self):
        return self.state in ("merged", "squashed")

    @property
    def has_remote(self):
        return self.remote != "-"


def load(base):
    args = [STATUS, "--porcelain"]
    if base:
        args += ["--against", base]
    r = subprocess.run(["bash", *args], text=True, capture_output=True)
    if r.returncode != 0:
        sys.exit((r.stderr or "branch-status.sh failed").strip())
    return [Branch(line) for line in r.stdout.splitlines() if line.strip()]


# ------------------------------------------------------------------ the UI --
def read_key(fd):
    ch = os.read(fd, 1).decode(errors="ignore")
    if ch != "\x1b":
        return ch
    seq = os.read(fd, 2).decode(errors="ignore")
    return {"[A": "up", "[B": "down", "[C": "right", "[D": "left"}.get(seq, "esc")


def pick(branches, base):
    """Full-screen checklist on /dev/tty. Returns True when confirmed."""
    tty_in = os.open("/dev/tty", os.O_RDONLY)
    out = open("/dev/tty", "w")
    old = termios.tcgetattr(tty_in)
    cursor, top = 0, 0
    width = max((len(b.name) for b in branches), default=8)
    try:
        tty.setraw(tty_in)
        # alternate screen: the checklist gets the whole terminal and the user's
        # scrollback comes back untouched when it exits
        out.write("\033[?1049h\033[?25l")
        while True:
            rows = max(6, (os.get_terminal_size().lines if sys.stdout.isatty() else 24) - 8)
            if cursor < top:
                top = cursor
            if cursor >= top + rows:
                top = cursor - rows + 1
            buf = ["\033[H\033[2J"]
            buf.append(f"{BOLD}select branches to delete{OFF}   "
                       f"{DIM}base: {base}{OFF}\r\n")
            buf.append(f"{DIM}space toggle - a all - m merged - enter confirm - q quit{OFF}\r\n\r\n")
            for i in range(top, min(top + rows, len(branches))):
                b = branches[i]
                box = f"{GRN}[x]{OFF}" if b.selected else "[ ]"
                colour = {"merged": GRN, "squashed": BLU}.get(b.state, YEL)
                label = "UNMERGED" if b.state == "unmerged" else b.state
                name = f"{b.name:<{width}}"
                if i == cursor:
                    name = f"{REV}{name}{OFF}"
                here = f" {DIM}(current){OFF}" if b.current else ""
                rem = f" {DIM}{b.remote}{OFF}" if b.has_remote else f" {DIM}local-only{OFF}"
                buf.append(f" {box} {name}  {colour}{label:<9}{OFF}"
                           f" {DIM}+{b.ahead}/-{b.behind}{OFF}{rem}{here}\r\n")
            if len(branches) > rows:
                buf.append(f"{DIM} ... {top + 1}-{min(top + rows, len(branches))} of {len(branches)}{OFF}\r\n")
            n = sum(b.selected for b in branches)
            unm = sum(b.selected and not b.finished for b in branches)
            tail = f"{RED} ({unm} unmerged){OFF}" if unm else ""
            buf.append(f"\r\n {BOLD}{n}{OFF} selected{tail}\r\n")
            out.write("".join(buf))
            out.flush()

            k = read_key(tty_in)
            if k in ("q", "esc", "\x03"):
                return False
            if k in ("up", "k"):
                cursor = (cursor - 1) % len(branches)
            elif k in ("down", "j"):
                cursor = (cursor + 1) % len(branches)
            elif k == " ":
                branches[cursor].selected = not branches[cursor].selected
                cursor = min(cursor + 1, len(branches) - 1)
            elif k == "a":
                want = not all(b.selected for b in branches)
                for b in branches:
                    b.selected = want
            elif k == "m":
                for b in branches:
                    b.selected = b.finished
            elif k in ("\r", "\n"):
                return True
    finally:
        termios.tcsetattr(tty_in, termios.TCSADRAIN, old)
        out.write("\033[?1049l\033[?25h")
        out.flush()
        out.close()
        os.close(tty_in)


def ask(question, default=False, assume_yes=False):
    hint = "[Y/n]" if default else "[y/N]"
    if assume_yes:
        print(f"{question} {hint} {GRN}y{OFF} (--yes)")
        return True
    try:
        with open("/dev/tty", "r") as tin, open("/dev/tty", "w") as tout:
            tout.write(f"{question} {hint} ")
            tout.flush()
            a = tin.readline().strip().lower()
    except OSError:
        return default
    return default if a == "" else a in ("y", "yes")


def typed_confirm(word, assume_yes=False):
    if assume_yes:
        return True
    try:
        with open("/dev/tty", "r") as tin, open("/dev/tty", "w") as tout:
            tout.write(f"unmerged work will be lost. type {BOLD}{word}{OFF} to confirm: ")
            tout.flush()
            return tin.readline().strip() == word
    except OSError:
        return False


# ----------------------------------------------------------------- the job --
def main(argv):
    flags = {"all": False, "merged": False, "yes": False, "dry": False,
             "remote": None, "base": None}
    it = iter(argv)
    for a in it:
        if a in ("-h", "--help"):
            print(__doc__)
            return 0
        elif a == "--all":
            flags["all"] = True
        elif a == "--merged":
            flags["merged"] = True
        elif a in ("-y", "--yes"):
            flags["yes"] = True
        elif a in ("-n", "--dry-run"):
            flags["dry"] = True
        elif a == "--remote":
            flags["remote"] = True
        elif a == "--no-remote":
            flags["remote"] = False
        elif a in ("--against", "-a"):
            flags["base"] = next(it, None)
        else:
            sys.exit(f"delete-branches: unknown flag '{a}' - run with --help")

    base = flags["base"] or subprocess.run(
        ["bash", "-c", f'. "{HERE}/branch-lib.sh"; default_branch'],
        text=True, capture_output=True).stdout.strip() or "main"
    remote = subprocess.run(
        ["bash", "-c", f'. "{HERE}/branch-lib.sh"; remote_name'],
        text=True, capture_output=True).stdout.strip() or "origin"

    branches = load(flags["base"])
    if not branches:
        print(f"no branches besides {base} - nothing to delete")
        return 0

    if flags["all"]:
        for b in branches:
            b.selected = True
    elif flags["merged"]:
        for b in branches:
            b.selected = b.finished

    preselected = any(b.selected for b in branches)
    # a real terminal is required for the checklist; otherwise the flags decide
    interactive = (sys.stdout.isatty() and os.path.exists("/dev/tty")
                   and not (flags["yes"] and preselected))
    if interactive:
        try:
            if not pick(branches, base):
                print("aborted - nothing deleted")
                return 1
        except OSError:
            if not preselected:
                sys.exit("no terminal available - use --all, --merged or --against with -y")
    elif not preselected:
        sys.exit("no terminal available - use --all or --merged to choose non-interactively")

    chosen = [b for b in branches if b.selected]
    if not chosen:
        print("nothing selected")
        return 0

    print(f"{BOLD}about to delete {len(chosen)} branch(es):{OFF}")
    for b in chosen:
        colour = {"merged": GRN, "squashed": BLU}.get(b.state, YEL)
        force = f" {RED}force{OFF}" if not b.finished else ""
        cur = f" {DIM}(checked out - will switch to {base} first){OFF}" if b.current else ""
        print(f"  {colour}{b.state:<9}{OFF} {b.name}{force}{cur}")
    unmerged = [b for b in chosen if not b.finished]

    if flags["dry"]:
        print(f"\n{BOLD}dry run - nothing deleted{OFF}")
        for b in chosen:
            print(f"  git branch {'-D' if not b.finished else '-d'} {b.name}")
        if flags["remote"] is not False:
            rem = [b.name for b in chosen if b.has_remote]
            if rem:
                print(f"  git push {remote} --delete {' '.join(rem)}")
        return 0

    if not ask(f"\ndelete {len(chosen)} local branch(es)?", False, flags["yes"]):
        print("aborted - nothing deleted")
        return 1
    if unmerged and not typed_confirm("delete", flags["yes"]):
        print("aborted - nothing deleted")
        return 1

    # Git refuses to delete the branch you are standing on, so step onto the
    # base branch first - but only when the tree is clean enough to survive it.
    if any(b.current for b in chosen):
        _, dirty = git("diff", "--quiet", check=False)
        _, staged = git("diff", "--cached", "--quiet", check=False)
        if dirty or staged:
            sys.exit("working tree is dirty - commit or stash before deleting the current branch")
        out, rc = git("checkout", base, check=False)
        if rc:
            sys.exit(f"could not check out {base} - not deleting the current branch")
        print(f"switched to {base}")

    deleted, failed = [], []
    for b in chosen:
        _, rc = git("branch", "-D" if not b.finished else "-d", b.name, check=False)
        (deleted if rc == 0 else failed).append(b)
    for b in deleted:
        print(f"{GRN}deleted{OFF} {b.name}")
    for b in failed:
        print(f"{RED}could not delete{OFF} {b.name}")

    on_remote = [b for b in deleted if b.has_remote]
    if on_remote and flags["remote"] is not False:
        do_it = flags["remote"] is True or ask(
            f"also delete {len(on_remote)} branch(es) on {remote}?", False, flags["yes"])
        if do_it:
            names = [b.name for b in on_remote]
            sys.stdout.flush()  # the push streams straight to the terminal
            _, rc = git("push", remote, "--delete", *names, check=False, capture=False)
            if rc == 0:
                print(f"{GRN}deleted on {remote}:{OFF} {', '.join(names)}")
            else:
                print(f"{RED}remote delete failed{OFF} - they are gone locally only")

    print(f"\n{len(deleted)} deleted, {len(failed)} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    try:
        sys.exit(main(sys.argv[1:]))
    except KeyboardInterrupt:
        print("\naborted")
        sys.exit(130)
