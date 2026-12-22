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

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: "#0B1612", alignItems: "center", justifyContent: "center" }}>
        <Text style={{ color: "#D4AF37", fontSize: 16, fontWeight: "700" }}>جاري التحقق...</Text>
      </View>
    );
  }

  if (!unlocked || changingPass) {
    const isFirstSetup = !savedPass || !savedUser || !savedPhone;
    const handleSubmit = async () => {
      setErrMsg("");
      const uClean = inputUser.trim();
      const phClean = inputPhone.trim();
      const pClean = inputPass.trim();

      if (isFirstSetup) {
        if (uClean.length < 3) { setErrMsg("أدخل اسم المستخدم (3 أحرف على الأقل)"); return; }
        if (phClean.replace(/[^\d]/g, "").replace(/^00+/, "").length < 8) { setErrMsg("أدخل رقم الهاتف الصحيح"); return; }
        if (!otpSent) { sendWaCode(phClean, "تفعيل حساب المدير"); return; }
        if (inputOtp.trim() !== otpCode) { setErrMsg("كود التحقق غير صحيح"); return; }
        if (pClean.length < 4) { setErrMsg("أدخل كلمة المرور (4 أحرف على الأقل)"); return; }
        if (pClean !== confirmPass.trim()) { setErrMsg("كلمتا المرور غير متطابقتين"); return; }
        await AsyncStorage.setItem("masrofi_admin_lock_username", uClean).catch(() => {});
        await AsyncStorage.setItem("masrofi_admin_lock_password", pClean).catch(() => {});
        await AsyncStorage.setItem("masrofi_admin_lock_phone", phClean).catch(() => {});
        setSavedUser(uClean);
        setSavedPass(pClean);
        setSavedPhone(phClean);
        setInputPass("");
        setConfirmPass("");
        setOtpSent(false);
        setUnlocked(true);
        return;
      }

      if (changingPass) {
        if (inputOtp.trim() !== otpCode) { setErrMsg("كود التحقق غير صحيح"); return; }
        if (pClean.length < 4) { setErrMsg("كلمة المرور الجديدة يجب أن تكون 4 أحرف على الأقل"); return; }
        if (pClean !== confirmPass.trim()) { setErrMsg("كلمتا المرور غير متطابقتين"); return; }
        await AsyncStorage.setItem("masrofi_admin_lock_password", pClean).catch(() => {});
        setSavedPass(pClean);
        setInputPass("");
        setConfirmPass("");
        setInputOtp("");
        setOtpSent(false);
        setChangingPass(false);
        setUnlocked(true);
        return;
      }

      if (uClean.toLowerCase() === String(savedUser).toLowerCase() && pClean === savedPass) {
        setInputPass("");
        setUnlocked(true);
      } else {
        setErrMsg("اسم المستخدم أو كلمة المرور غير صحيحة");
      }
    };

    return (
      <ScrollView contentContainerStyle={{ flexGrow: 1, backgroundColor: "#0B1612", justifyContent: "center", padding: 24 }}>
        <View style={{ backgroundColor: "#13261F", borderRadius: 20, padding: 22, borderWidth: 1, borderColor: "#25463A" }}>
          <Text style={{ color: "#D4AF37", fontSize: 21, fontWeight: "800", textAlign: "center", marginBottom: 6 }}>
            {isFirstSetup ? "إعداد حساب المدير" : changingPass ? "تغيير كلمة مرور المدير" : "تسجيل دخول الإدارة"}
          </Text>
          <Text style={{ color: "#A3B8B0", fontSize: 13, textAlign: "center", marginBottom: 18 }}>
            {isFirstSetup
              ? "أدخل اسم المستخدم ورقم هاتفك لتأكيده بكود واتساب ثم عيّن كلمة المرور"
              : changingPass
              ? `أدخل كود واتساب المرسل إلى رقمك (${savedPhone}) ثم كلمة المرور الجديدة`
              : "أدخل اسم المستخدم وكلمة المرور للدخول"}
          </Text>

          {!changingPass && (
            <TextInput
              value={inputUser}
              onChangeText={setInputUser}
              placeholder="اسم المستخدم"
              placeholderTextColor="#6E857D"
              autoCapitalize="none"
              style={{ backgroundColor: "#0B1612", color: "#FFFFFF", borderWidth: 1, borderColor: "#2E5446", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, textAlign: "right", marginBottom: 12 }}
            />
          )}

          {isFirstSetup && (
            <>
              <TextInput
                value={inputPhone}
                onChangeText={setInputPhone}
                placeholder="رقم الهاتف (مثل 96170771176)"
                placeholderTextColor="#6E857D"
                keyboardType="phone-pad"
                style={{ backgroundColor: "#0B1612", color: "#FFFFFF", borderWidth: 1, borderColor: "#2E5446", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, textAlign: "right", marginBottom: 10 }}
              />
              <Pressable
                onPress={() => sendWaCode(inputPhone, "تفعيل حساب المدير")}
                style={{ backgroundColor: "#1B4D38", borderWidth: 1, borderColor: "#2E7D5B", borderRadius: 10, paddingVertical: 10, alignItems: "center", marginBottom: 12 }}
              >
                <Text style={{ color: "#D4AF37", fontSize: 13, fontWeight: "700" }}>
                  {otpSent ? "إعادة إرسال الكود عبر واتساب" : "إرسال كود التحقق عبر واتساب"}
                </Text>
              </Pressable>
            </>
          )}

          {((isFirstSetup && otpSent) || changingPass) && (
            <>
              <TextInput
                value={inputOtp}
                onChangeText={setInputOtp}
                placeholder="أدخل كود التحقق (6 أرقام)"
                placeholderTextColor="#6E857D"
                keyboardType="number-pad"
                style={{ backgroundColor: "#0B1612", color: "#D4AF37", fontWeight: "800", borderWidth: 1, borderColor: "#D4AF37", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, textAlign: "center", marginBottom: 12 }}
              />
              <TextInput
                value={inputPass}
                onChangeText={setInputPass}
                placeholder="كلمة المرور"
                placeholderTextColor="#6E857D"
                secureTextEntry
                style={{ backgroundColor: "#0B1612", color: "#FFFFFF", borderWidth: 1, borderColor: "#2E5446", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, textAlign: "right", marginBottom: 12 }}
              />
              <TextInput
                value={confirmPass}
                onChangeText={setConfirmPass}
                placeholder="تأكيد كلمة المرور"
                placeholderTextColor="#6E857D"
                secureTextEntry
                style={{ backgroundColor: "#0B1612", color: "#FFFFFF", borderWidth: 1, borderColor: "#2E5446", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, textAlign: "right", marginBottom: 12 }}
              />
            </>
          )}

          {!isFirstSetup && !changingPass && (
            <TextInput
              value={inputPass}
              onChangeText={setInputPass}
              placeholder="كلمة المرور"
              placeholderTextColor="#6E857D"
              secureTextEntry
              style={{ backgroundColor: "#0B1612", color: "#FFFFFF", borderWidth: 1, borderColor: "#2E5446", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, textAlign: "right", marginBottom: 12 }}
            />
          )}

          {errMsg ? <Text style={{ color: "#FF7A7A", fontSize: 13, textAlign: "center", marginBottom: 10 }}>{errMsg}</Text> : null}

          <Pressable onPress={handleSubmit} style={{ backgroundColor: "#1F7A54", borderRadius: 12, paddingVertical: 13, alignItems: "center" }}>
            <Text style={{ color: "#FFFFFF", fontSize: 15, fontWeight: "800" }}>
              {isFirstSetup ? (otpSent ? "تأكيد وحفظ الدخول" : "إرسال كود واتساب للمتابعة") : changingPass ? "حفظ كلمة المرور الجديدة" : "دخول الإدارة"}
            </Text>
          </Pressable>

          {!isFirstSetup && !changingPass && (
            <Pressable
              onPress={() => { setChangingPass(true); sendWaCode(savedPhone || "", "تغيير كلمة المرور"); }}
              style={{ marginTop: 14, alignItems: "center", paddingVertical: 6 }}
            >
              <Text style={{ color: "#D4AF37", fontSize: 13, fontWeight: "700" }}>تغيير كلمة المرور (إرسال كود واتساب)</Text>
            </Pressable>
          )}

          {changingPass && (
            <Pressable onPress={() => { setChangingPass(false); setErrMsg(""); }} style={{ marginTop: 10, alignItems: "center", paddingVertical: 6 }}>
              <Text style={{ color: "#A3B8B0", fontSize: 13 }}>إلغاء</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {children}
      <View style={{ backgroundColor: "#0F2019", paddingTop: 10, paddingBottom: 38, paddingHorizontal: 16, borderTopWidth: 1, borderTopColor: "#224035", flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: "#A3B8B0", fontSize: 12 }}>هاتف المدير: {savedPhone}</Text>
        <Pressable
          onPress={() => { setChangingPass(true); sendWaCode(savedPhone || "", "تغيير كلمة المرور"); }}
          style={{ backgroundColor: "#183328", borderWidth: 1, borderColor: "#2E5A49", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 }}
        >
          <Text style={{ color: "#D4AF37", fontSize: 12, fontWeight: "700" }}>تغيير كلمة المرور</Text>
        </Pressable>
      </View>
    </View>
  );
}
