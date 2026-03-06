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

export default function App() {

  // ===== state =====
  const [currentTime, setCurrentTime] = useState("");
  const [timeInput, setTimeInput] = useState("07:00");

  const [selectedDates, setSelectedDates] = useState([]);
  const [openCalendar, setOpenCalendar] = useState(false);

  const [alarms, setAlarms] = useState([]);

  const [alarmSound, setAlarmSound] = useState("/alarm.mp3");
  const [alarmName, setSoundName] = useState("デフォルト音");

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

    const formatted = date.format("YYYY-MM-DD");

    setSelectedDates(prev =>
      prev.includes(formatted)
        ? prev.filter(d => d !== formatted)
        : [...prev, formatted]
    );

  }, []);

  // ===== 音楽アップロード =====
  const handleMusicUpload = useCallback((e) => {

    const file = e.target.files[0];
    if (!file) return;

    const url = URL.createObjectURL(file);

    setAlarmSound(url);
    setSoundName(file.name);

  }, []);

  // ===== アラーム追加 =====
  const addAlarm = useCallback(() => {

    if (!timeInput || selectedDates.length === 0) return;

    const newAlarms = selectedDates.map(date => ({
      datetime: `${date}T${timeInput}`,
      isRinging: false,
      hasTriggered: false,
      enabled: true
    }));

    setAlarms(prev =>
      [...prev, ...newAlarms].sort(
        (a, b) => new Date(a.datetime) - new Date(b.datetime)
      )
    );

    setSelectedDates([]);
    setOpenCalendar(false);

  }, [timeInput, selectedDates]);

  // ===== ON/OFF切り替え =====
  const toggleAlarm = useCallback((index) => {

    setAlarms(prev =>
      prev.map((alarm, i) =>
        i === index
          ? { ...alarm, enabled: !alarm.enabled }
          : alarm
      )
    );

  }, []);

  // ===== 停止 =====
  const stopAlarm = useCallback((index) => {

    setAlarms(prev =>
      prev.map((a, i) =>
        i === index ? { ...a, isRinging: false } : a
      )
    );

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

  }, []);

  // ===== スヌーズ =====
  const snoozeAlarm = useCallback((index) => {

    const snooze = new Date();
    snooze.setMinutes(snooze.getMinutes() + 5);

    const yyyy = snooze.getFullYear();
    const mm = String(snooze.getMonth() + 1).padStart(2, "0");
    const dd = String(snooze.getDate()).padStart(2, "0");
    const hh = String(snooze.getHours()).padStart(2, "0");
    const min = String(snooze.getMinutes()).padStart(2, "0");

    const newDatetime = `${yyyy}-${mm}-${dd}T${hh}:${min}`;

    setAlarms(prev =>
      prev.map((a, i) =>
        i === index
          ? {
              ...a,
              datetime: newDatetime,
              isRinging: false,
              hasTriggered: false
            }
          : a
      )
    );

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

  }, []);

  // ===== 削除 =====
  const deleteAlarm = useCallback((index) => {

    setAlarms(prev => prev.filter((_, i) => i !== index));

  }, []);

  // ===== アラーム判定 =====
  useEffect(() => {

    const timer = setInterval(() => {

      const now = new Date();

      setAlarms(prev =>
        prev.map(alarm => {

          if (!alarm.enabled) return alarm;

          const alarmDate = new Date(alarm.datetime);
          const diff = now - alarmDate;

          const match = diff >= 0 && diff < 60000;

          if (match && !alarm.hasTriggered) {

            if (audioRef.current) {
              audioRef.current.loop = true;
              audioRef.current.play();
            }

            return {
              ...alarm,
              isRinging: true,
              hasTriggered: true
            };
          }

          return alarm;

        })
      );

    }, 1000);

    return () => clearInterval(timer);

  }, []);

  // ===== ソート =====
  const sortedAlarms = useMemo(() => {

    return [...alarms].sort(
      (a, b) => new Date(a.datetime) - new Date(b.datetime)
    );

  }, [alarms]);

  // ===== UI =====
  return (

    <Box
      sx={{
        minHeight: "100vh",
        width : "100vw",
        bgcolor: "primary.light",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        p: 2
      }}
    >

      <Card sx={{ p: 4, width: "100%", maxWidth: 450, borderRadius: 4 }}>

        <Stack spacing={2} alignItems="center">

          <Typography variant="h4" fontWeight="bold">
            アラーム
          </Typography>

          <Typography variant="h5">
            {currentTime}
          </Typography>

          <Button variant="outlined" component="label" fullWidth>
            アラーム音楽を選択
            <input hidden type="file" accept="audio/*" onChange={handleMusicUpload}/>
          </Button>

          <Typography variant="body2">
            現在の音楽：{alarmName}
          </Typography>

          <Button
            variant="outlined"
            fullWidth
            onClick={() => setOpenCalendar(prev => !prev)}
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
                  const selected = selectedDates.includes(formatted);

                  return (
                    <PickersDay
                      {...DayProps}
                      day={day}
                      selected={selected}
                      sx={{
                        bgcolor: selected ? "primary.main" : undefined,
                        color: selected ? "white" : undefined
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
            onChange={e => setTimeInput(e.target.value)}
            fullWidth
          />

          <Button
            variant="contained"
            fullWidth
            disabled={selectedDates.length === 0}
            onClick={addAlarm}
          >
            アラーム追加
          </Button>

          <Stack spacing={1} width="100%">

            {sortedAlarms.map((alarm, index) => (

              <Stack
                key={index}
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{
                  bgcolor: "grey.100",
                  p: 1,
                  borderRadius: 2
                }}
              >

                <Switch
                  checked={alarm.enabled}
                  onChange={() => toggleAlarm(index)}
                />

                <Typography>
                  {alarm.datetime.replace("T", " ")}
                </Typography>

                <Stack direction="row" spacing={1}>

                  {alarm.isRinging && (
                    <>
                      <Button
                        size="small"
                        color="warning"
                        onClick={() => snoozeAlarm(index)}
                      >
                        スヌーズ
                      </Button>

                      <Button
                        size="small"
                        color="error"
                        onClick={() => stopAlarm(index)}
                      >
                        停止
                      </Button>
                    </>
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

        <audio ref={audioRef} src={alarmSound} preload="auto"/>

      </Card>

    </Box>
  );
}