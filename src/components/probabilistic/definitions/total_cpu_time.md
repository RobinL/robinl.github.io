**Total CPU time** is the sum of active work across all CPU threads (e.g. 4 threads working for 10 seconds = 40 CPU seconds).

**Wall time** is the actual clock time you wait for the result (10 seconds in that example). Adding threads can cut wall time while increasing total CPU time due to coordination overhead.
