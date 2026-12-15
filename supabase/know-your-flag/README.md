# Know Your Flag: the players' database

The Victory Day game keeps its players and scores in its **own Supabase project**, apart from the
site's users. Players only pick a username; there's no sign-in to set up.

1. **Create a new project** in Supabase (the free plan is enough).
2. **SQL editor:** paste all of `setup.sql` and run it once.
3. **Environment variables**, in `.env` and on Vercel, then redeploy. From Project Settings > API:
   - `KNOW_YOUR_FLAG_DB_URL`: the project URL
   - `KNOW_YOUR_FLAG_DB_SECRET`: the **secret** key (`sb_secret_…`). Only the site's server uses it:
     never share it or put it in a `NEXT_PUBLIC_` variable.

## One try each

- **The device** is remembered with a cookie: one finished game, ever. If the page closes mid-game,
  that player may start again once.
- **The username** must be free (RAFI and rafi count as the same).
- **The IP address** limits how many people can play from one connection, and how fast anyone can try.
  It isn't one player per address: everyone on a campus Wi-Fi, and many on mobile data, share one.
  Addresses are stored scrambled.

The limits are in the `flag_settings` table. Changes there apply at once, with no deploy.

Someone determined can still play again from a private window or another device. `same_browser_before`
in `flag_players` is above 0 when the same kind of browser had already played from the same address:
check those before giving prizes. (It can also be a friend with the same phone.)

To take someone off the scoreboard, such as for a rude username, set `hidden` to true on their row.
To let someone play again, delete their row.

**When it ends:** the site goes back to normal by itself at the time set in
`src/lib/know-your-flag.ts`. The scores stay here: download `flag_players` as CSV if you want to keep
them, then delete this project.
