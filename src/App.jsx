import { useState, useEffect, useRef, useCallback } from "react";
import {
  Box,
  Button,
  Card,
  Typography,
  TextField,
  Stack,
} from "@mui/material";

import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DateCalendar } from "@mui/x-date-pickers/DateCalendar";
import { PickersDay } from "@mui/x-date-pickers/PickersDay";

export default function App() {
  // ===== state =====
  const [currentTime, setCurrentTime] = useState("");
  const [timeInput, setTimeInput] = useState("07:00");
  const [selectedDates, setSelectedDates] = useState([]);
  const [alarms, setAlarms] = useState([]);
  const [openCalendar, setOpenCalendar] = useState(false);

  const audioRef = useRef(null);

  // ===== 現在時刻表示 =====
  // ===== useEffect = 時間を動かし続ける仕組み =====
  // ===== setInterval～1000); = １秒ごとに処理を繰り返す仕組み =====
  // ===== setCurrentTime = 画面の時刻を書き換える関数 =====
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);
// ===== 画面を離れたときタイマーをとめる役割 =====
    return () => clearInterval(timer);
  }, []);

  // ===== 日付トグル選択（複数） =====
  const toggleDate = useCallback((date) => {
    const formatted = date.format("YYYY-MM-DD");

    setSelectedDates((prev) =>
      prev.includes(formatted)
        ? prev.filter((d) => d !== formatted)
        : [...prev, formatted]
    );
  },[]);

  // ===== アラーム追加 =====
  const addAlarm = useCallback(() => {
    if (!timeInput || selectedDates.length === 0) return;

    const newAlarms = selectedDates.map((date) => ({
      datetime: `${date}T${timeInput}`,
      isRinging: false,
      hasTriggered: false,
    }));

    setAlarms((prev) => [...prev, ...newAlarms]);
    setSelectedDates([]);
    setOpenCalendar(false);
  },[timeInput, selectedDates]);

  // ===== アラーム停止 =====
  const stopAlarm = useCallback((index) => {
    setAlarms((prev) =>
      prev.map((a, i) =>
        i === index ? { ...a, isRinging: false } : a
      )
    );

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  },[]);

  // ===== アラーム削除 =====
  const deleteAlarm = useCallback((index) => {
    setAlarms((prev) => prev.filter((_, i) => i !== index));
  },[]);

  // ===== アラーム判定 =====
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();

      setAlarms((prev) =>
        prev.map((alarm) => {
          const alarmDate = new Date(alarm.datetime);

          const match =
            now.getFullYear() === alarmDate.getFullYear() &&
            now.getMonth() === alarmDate.getMonth() &&
            now.getDate() === alarmDate.getDate() &&
            now.getHours() === alarmDate.getHours() &&
            now.getMinutes() === alarmDate.getMinutes();

          if (match && !alarm.hasTriggered) {
            audioRef.current?.play();
            return {
              ...alarm,
              isRinging: true,
              hasTriggered: true,
            };
          }

          return alarm;
        })
      );
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // ===== UI =====
  return (
    <Box
      sx={{
        height: "100vh",
        width: "100vw",
        bgcolor: "primary.light",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        p: 2,
      }}
    >
      <Card sx={{ p: 4, width: 450, borderRadius: 4 }}>
        <Stack spacing={2} alignItems="center">
          <Typography variant="h4" fontWeight="bold">
            アラーム
          </Typography>

          <Typography variant="h5">{currentTime}</Typography>

          <Button
            variant="outlined"
            fullWidth
            onClick={() => setOpenCalendar((prev) => !prev)}
          >
            日付を選択（{selectedDates.length}件）
          </Button>

          {openCalendar && (
            <LocalizationProvider dateAdapter={AdapterDayjs}>
              <DateCalendar
                disablePast
                onChange={toggleDate}
                renderDay={(day, _value, DayProps) => {
                  const formatted = day.format("YYYY-MM-DD");
                  const isSelected = selectedDates.includes(formatted);

                  return (
                    <PickersDay
                      {...DayProps}
                      day={day}
                      selected={isSelected}
                      sx={{
                        bgcolor: isSelected ? "primary.main" : undefined,
                        color: isSelected ? "white" : undefined,
                        fontWeight: isSelected ? "bold" : undefined,
                        borderRadius: "50%",
                        "&:hover": {
                          bgcolor: isSelected
                            ? "primary.dark"
                            : "action.hover",
                        },
                      }}
                    />
                  );
                }}
              />

            </LocalizationProvider>
          )}

          <TextField
            type="time"
            value={timeInput}
            onChange={(e) => setTimeInput(e.target.value)}
            fullWidth
            inputProps={{ step: 300 }}
          />

          <Button
            variant="contained"
            fullWidth
            disabled={selectedDates.length === 0}
            onClick={addAlarm}
          >
            アラーム追加
          </Button>

          <Stack spacing={1} sx={{ width: "100%" }}>
            {alarms.map((alarm, index) => (
              <Stack
                key={index}
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{
                  bgcolor: "grey.100",
                  p: 1,
                  borderRadius: 2,
                }}
              >
                <Typography>
                  {alarm.datetime.replace("T", " ")}
                </Typography>

                <Stack direction="row" spacing={1}>
                  {alarm.isRinging && (
                    <Button
                      size="small"
                      color="error"
                      onClick={() => stopAlarm(index)}
                    >
                      停止
                    </Button>
                  )}
                  <Button
                    size="small"
                    onClick={() => deleteAlarm(index)}
                  >
                    削除
                  </Button>
                </Stack>
              </Stack>
            ))}
          </Stack>
        </Stack>

        <audio ref={audioRef} src="/alarm.mp3" preload="auto" />
      </Card>
    </Box>
  );
}
