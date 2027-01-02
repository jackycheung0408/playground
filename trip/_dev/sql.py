#!/usr/bin/env python3
"""旅帖 SQL：test＝同一交易實測後回滾，不留資料；apply＝正式套用（要先問使用者）。要 SUPABASE_ACCESS_TOKEN。"""
import os, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, "../../town/_dev/tools/sql"))
import sql as T
rd = lambda f: open(os.path.join(H, f), encoding="utf-8").read()
be = T.ApiBackend(os.environ["SUPABASE_ACCESS_TOKEN"]); cmd = (sys.argv[1:] or [""])[0]
if cmd == "test":
    try: be.run("begin;\n" + rd("trip.sql") + "\n" + rd("trip_test.sql") + "\nrollback;"); sys.exit("沒有 REPORT")
    except T.SqlError as e:
        m = str(e); i = m.find("REPORT"); print(m[i:].split("CONTEXT")[0] if i >= 0 else "失敗：" + m); sys.exit(i < 0 or "❌" in m)
elif cmd == "apply": be.run("begin;\n" + rd("trip.sql") + "\ncommit;"); print("已套用")
else: print(__doc__)
