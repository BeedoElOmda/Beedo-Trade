P=io.github.beedoelomda.beedotrade
adb install -r -g out/*.apk
adb shell settings put system font_scale $FONT
[ "$FONT" = 2.0 ] && adb shell settings put secure high_text_contrast_enabled 1
adb logcat -b all -c; adb logcat -b all -G 16M
adb root; sleep 3; adb wait-for-device; adb shell settings put system font_scale $FONT
for off in 3 4 5 6 7 8 9 11; do
  adb shell pm clear $P >/dev/null; sleep 5; adb shell pm grant $P android.permission.POST_NOTIFICATIONS
  adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
  sleep $off; A=$(adb shell pidof $P)
  adb shell 'kill -9 $(pidof com.google.android.gms.persistent) $(pidof com.google.android.gms)'
  for s in 1 2 3; do sleep 4; echo "play services killed at ${off}s: pid before=$A now=$(adb shell pidof $P) front=$(adb shell dumpsys activity activities | grep -m1 -oE 'topResumedActivity.*' | grep -oE '[a-z.]+/[A-Za-z.]+')"; done
done
echo "== why"; adb logcat -b events,main,system -d | grep -iE "am_kill|Killing" | grep beedo | grep -v "clear data" | head -20
echo "== exit info"; adb shell dumpsys activity exit-info $P | grep -E "timestamp|reason|description|importance|pss" | head -60
echo "== events"; adb logcat -b events -d | grep -E "am_kill|am_proc_died|am_crash|am_anr|wm_finish|wm_destroy|wm_relaunch|wm_on_stop" | grep -E "beedo|webview|launcher" | head -40
echo "== main"; adb logcat -b main,system,crash -d | grep -iE "lowmemorykiller|lmkd|Force (stopping|finishing)|Killing .*(beedo|webview)|has died|Fatal signal|F DEBUG|chromium.*(ERROR|FATAL)|FATAL EXC" | head -50
adb shell cat /proc/meminfo | head -3
