import React from "react";
import { Linking, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

export function AdminPasswordGate({ children }: { children: React.ReactNode }) {
  const [unlocked, setUnlocked] = React.useState(false);
  const [savedUser, setSavedUser] = React.useState<string | null>(null);
  const [savedPass, setSavedPass] = React.useState<string | null>(null);
  const [savedPhone, setSavedPhone] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);

  const [inputUser, setInputUser] = React.useState("");
  const [inputPhone, setInputPhone] = React.useState("");
  const [inputPass, setInputPass] = React.useState("");
  const [confirmPass, setConfirmPass] = React.useState("");

  const [otpSent, setOtpSent] = React.useState(false);
  const [otpCode, setOtpCode] = React.useState("");
  const [inputOtp, setInputOtp] = React.useState("");
  const [changingPass, setChangingPass] = React.useState(false);
  const [errMsg, setErrMsg] = React.useState("");

  React.useEffect(() => {
    Promise.all([
      AsyncStorage.getItem("masrofi_admin_lock_username"),
      AsyncStorage.getItem("masrofi_admin_lock_password"),
      AsyncStorage.getItem("masrofi_admin_lock_phone"),
    ])
      .then(([u, p, ph]) => {
        setSavedUser(u && u.trim() ? u.trim() : null);
        setSavedPass(p && p.trim() ? p.trim() : null);
        setSavedPhone(ph && ph.trim() ? ph.trim() : null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const sendWaCode = (phoneTarget: string, purpose: string) => {
    const cleanDigits = String(phoneTarget || "").replace(/[^\d]/g, "").replace(/^00+/, "");
    if (cleanDigits.length < 8) {
      setErrMsg("أدخل رقم الهاتف الصحيح مع رمز الدولة (مثل 96170...)");
      return;
    }
    setErrMsg("");
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setOtpCode(code);
    setInputOtp("");
    setOtpSent(true);
    const msg = encodeURIComponent(`كود التحقق (${purpose}) لإدارة تطبيق حساباتي هو: ${code}`);
    const waUrl = ["https://", "wa.me/", cleanDigits, "?text=", msg].join("");
    Linking.openURL(waUrl).catch(() => {});
  };
