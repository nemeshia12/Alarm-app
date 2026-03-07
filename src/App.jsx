import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Box,
  Button,
  Card,
  Typography,
  TextField,
  Stack,
  Switch,
} from "@mui/material";

import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DateCalendar } from "@mui/x-date-pickers/DateCalendar";
import { PickersDay } from "@mui/x-date-pickers/PickersDay";
import dayjs from "dayjs";

export default function App() {
  const [currentTime, setCurrentTime] = useState("");
  const [timeInput, setTimeInput] = useState("07:00");
  const [selectedDates, setSelectedDates] = useState([]);
  const [openCalendar, setOpenCalendar] = useState(false);
  const [alarms, setAlarms] = useState([]);

  const [alarmSound, setAlarmSound] = useState("/Alarm-app/alarm.mp3");
  const [alarmName, setAlarmName] = useState("デフォルト音");

  const audioRef = useRef(null);

  // ===== 現在時刻 =====
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // ===== 日付選択 =====
  const toggleDate = useCallback((date) => {
    if (!date) return;

    const formatted = date.format("YYYY-MM-DD");

    setSelectedDates((prev) =>
      prev.includes(formatted)
        ? prev.filter((d) => d !== formatted)
        : [...prev, formatted]
    );
  }, []);

  const clearAllDates = useCallback(() => {
    setSelectedDates([]);
  }, []);

  // ===== 音楽アップロード =====
  const handleMusicUpload = useCallback((e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    setAlarmSound(url);
    setAlarmName(file.name);
  }, []);

  // ===== アラーム追加（ID管理） =====
  const addAlarm = useCallback(() => {
    if (!timeInput) return;

    const dates =
      selectedDates.length > 0
        ? selectedDates
        : [new Date().toISOString().split("T")[0]];

    const newAlarms = dates.map((date) => ({
      id: crypto.randomUUID(),
      datetime: `${date}T${timeInput}`,
      isRinging: false,
      hasTriggered: false,
      enabled: true,
    }));

    setAlarms((prev) =>
      [...prev, ...newAlarms].sort(
        (a, b) => new Date(a.datetime) - new Date(b.datetime)
      )
    );

    setSelectedDates([]);
    setOpenCalendar(false);
  }, [timeInput, selectedDates]);

  // ===== ON/OFF =====
  const toggleAlarm = useCallback((id) => {
    setAlarms((prev) =>
      prev.map((alarm) =>
        alarm.id === id
          ? { ...alarm, enabled: !alarm.enabled }
          : alarm
      )
    );
  }, []);

  // ===== 停止 =====
  const stopAlarm = useCallback(() => {
    setAlarms((prev) =>
      prev.map((alarm) => ({ ...alarm, isRinging: false }))
    );

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, []);

  // ===== スヌーズ =====
  const snoozeAlarm = useCallback((id) => {
    const snooze = new Date();
    snooze.setMinutes(snooze.getMinutes() + 5);

    const yyyy = snooze.getFullYear();
    const mm = String(snooze.getMonth() + 1).padStart(2, "0");
    const dd = String(snooze.getDate()).padStart(2, "0");
    const hh = String(snooze.getHours()).padStart(2, "0");
    const min = String(snooze.getMinutes()).padStart(2, "0");

    const newDatetime = `${yyyy}-${mm}-${dd}T${hh}:${min}`;

    setAlarms((prev) =>
      prev.map((alarm) =>
        alarm.id === id
          ? { ...alarm, datetime: newDatetime, isRinging: false, hasTriggered: false }
          : alarm
      )
    );

    stopAlarm();
  }, [stopAlarm]);

  // ===== 削除（安全停止付き） =====
  const deleteAlarm = useCallback((id) => {
    setAlarms((prev) => {
      const target = prev.find((a) => a.id === id);

      if (target?.isRinging && audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }

      return prev.filter((alarm) => alarm.id !== id);
    });
  }, []);

  // ===== アラーム判定 =====
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();

      setAlarms((prev) =>
        prev.map((alarm) => {
          if (!alarm.enabled) return alarm;

          const alarmDate = new Date(alarm.datetime);
          const diff = now - alarmDate;
          const isMatch = diff >= 0 && diff < 60000;

          if (isMatch && !alarm.hasTriggered) {
            if (audioRef.current) {
              audioRef.current.loop = true;
              audioRef.current.play();
            }

            return { ...alarm, isRinging: true, hasTriggered: true };
          }

          return alarm;
        })
      );
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const sortedAlarms = useMemo(() => {
    return [...alarms].sort(
      (a, b) => new Date(a.datetime) - new Date(b.datetime)
    );
  }, [alarms]);

  return (
    <Box
      sx={{
        minHeight: "100vh",
        width: "100vw",
        bgcolor: "primary.light",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        p: 2,
      }}
    >
      <Card sx={{ p: 4, width: "100%", maxWidth: 450, borderRadius: 4 }}>
        <Stack spacing={2} alignItems="center">

          <Typography variant="h4" fontWeight="bold">
            アラーム
          </Typography>

          <Typography variant="h5">{currentTime}</Typography>

          <Button variant="outlined" component="label" fullWidth>
            アラーム音楽を選択
            <input hidden type="file" accept="audio/*" onChange={handleMusicUpload} />
          </Button>

          <Typography variant="body2">
            現在の音楽：{alarmName}
          </Typography>

          <Button
            variant="outlined"
            fullWidth
            onClick={() => setOpenCalendar((prev) => !prev)}
          >
            日付を選択（{selectedDates.length}件）
          </Button>

          {openCalendar && (
            <>
              <LocalizationProvider dateAdapter={AdapterDayjs}>
                <DateCalendar
                  disablePast
                  value={null}
                  onChange={toggleDate}
                  slots={{
                    day: (props) => {
                      const formatted = props.day.format("YYYY-MM-DD");
                      const selected = selectedDates.includes(formatted);

                      return (
                        <PickersDay
                          {...props}
                          selected={selected}
                          sx={{
                            bgcolor: selected ? "primary.main" : undefined,
                            color: selected ? "white" : undefined,
                          }}
                        />
                      );
                    },
                  }}
                />
              </LocalizationProvider>

              <Button size="small" onClick={clearAllDates}>
                選択全解除
              </Button>
            </>
          )}

          <TextField
            type="time"
            value={timeInput}
            onChange={(e) => setTimeInput(e.target.value)}
            fullWidth
          />

          <Button
            variant="contained"
            fullWidth
            disabled={!timeInput}
            onClick={addAlarm}
          >
            アラーム追加
          </Button>

          <Stack spacing={1} width="100%">
            {sortedAlarms.map((alarm) => (
              <Stack
                key={alarm.id}
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ bgcolor: "grey.100", p: 1, borderRadius: 2 }}
              >
                <Switch
                  checked={alarm.enabled}
                  onChange={() => toggleAlarm(alarm.id)}
                />

                <Typography>
                  {alarm.datetime.replace("T", " ")}
                </Typography>

                <Stack direction="row" spacing={1}>
                  {alarm.isRinging && (
                    <>
                      <Button size="small" color="warning" onClick={() => snoozeAlarm(alarm.id)}>
                        スヌーズ
                      </Button>
                      <Button size="small" color="error" onClick={stopAlarm}>
                        停止
                      </Button>
                    </>
                  )}

                  <Button size="small" onClick={() => deleteAlarm(alarm.id)}>
                    削除
                  </Button>
                </Stack>
              </Stack>
            ))}
          </Stack>

        </Stack>

        <audio ref={audioRef} src={alarmSound} preload="auto" />
      </Card>
    </Box>
  );
}