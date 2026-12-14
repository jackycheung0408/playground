#!/usr/bin/env python3
"""全站帳號 SQL：回滾實測與套用（用 town/_dev/tools/sql/sql.py 的 ApiBackend，要 SUPABASE_ACCESS_TOKEN）。
  python3 _dev/tools/pg_sql.py test    # 全部 SQL＋實測在同一交易，最後 raise REPORT 回滾，不留資料
  python3 _dev/tools/pg_sql.py apply   # 正式套用（要先問使用者）
  python3 _dev/tools/pg_sql.py rollback  # 套用後出事：還原成套用前（_dev/supabase/pg_account_rollback.sql）
"""
import os, sys, re
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "town/_dev/tools/sql"))
import sql as T
FILES = ["_dev/supabase/pg_scores.sql", "_dev/supabase/pg_account.sql", "goldfish/_dev/supabase/gf_daily.sql", "bento/_dev/supabase/bento_daily.sql",
         "boba/_dev/supabase/boba_board.sql", "chunlian/_dev/supabase/cl_daily.sql", "golf/_dev/supabase/golf_daily.sql",
         "pore/_dev/supabase/pore_daily.sql", "zombie/_dev/supabase/zb_endless.sql"]
rd = lambda f: open(os.path.join(ROOT, f), encoding="utf-8").read()
def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    tok = os.environ.get("SUPABASE_ACCESS_TOKEN")
    if not tok: sys.exit("沒有 SUPABASE_ACCESS_TOKEN")
    be = T.ApiBackend(tok)
    if cmd == "test":
        body = "\n".join(rd(f) for f in FILES) + "\n" + rd("_dev/supabase/pg_account_test.sql")
        try:
            be.run("begin;\n" + body + "\nrollback;"); print("沒有 REPORT（不應該發生）"); sys.exit(1)
        except T.SqlError as e:
            m = str(e); i = m.find("REPORT")
            if i < 0: print("失敗：", m); sys.exit(1)
            rep = m[i:].split('CONTEXT')[0].replace('\\n', ' ').strip()
            for part in re.split(r" (?=[✓❌]|claim=|merge=|whoami=|delete=)", rep): print(part)
            sys.exit(1 if "❌" in rep else 0)
    elif cmd == "apply":
        if "--yes" not in sys.argv and input("輸入 APPLY 套用到正式站：") != "APPLY": sys.exit("取消")
        be.run("begin;\n" + "\n".join(rd(f) for f in FILES) + "\ncommit;"); print("已套用", len(FILES), "個檔")
    elif cmd == "rollback":
        if input("輸入 ROLLBACK 還原正式站：") != "ROLLBACK": sys.exit("取消")
        be.run("begin;\n" + rd("_dev/supabase/pg_account_rollback.sql") + "\ncommit;"); print("已還原")
    else: print(__doc__)
main()
