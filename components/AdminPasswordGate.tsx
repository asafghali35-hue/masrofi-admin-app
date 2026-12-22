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
  const [inputPass, setInputPass] = React.useState("");
  const [confirmPass, setConfirmPass] = React.useState("");
  const [inputPhone, setInputPhone] = React.useState("");
  const [changingPass, setChangingPass] = React.useState(false);
  const [otpCode, setOtpCode] = React.useState("");
  const [inputOtp, setInputOtp] = React.useState("");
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

  const startPasswordChange = () => {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setOtpCode(code);
    setInputOtp("");
    setInputPass("");
    setConfirmPass("");
    setErrMsg("");
    setChangingPass(true);
    const digits = String(savedPhone || "").replace(/[^\d]/g, "");
    if (digits.length >= 7) {
      const msg = encodeURIComponent(`كود التحقق لتغيير كلمة مرور إدارة مصروفي هو: ${code}`);
      const wa = ["https://", "wa.me/", digits, "?text=", msg].join("");
      Linking.openURL(wa).catch(() => {});
    }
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
    const handleAction = async () => {
      setErrMsg("");
      const uClean = inputUser.trim();
      const pClean = inputPass.trim();
      const phClean = inputPhone.trim();

      if (isFirstSetup) {
        if (uClean.length < 3) { setErrMsg("اسم المستخدم يجب أن يكون 3 أحرف على الأقل"); return; }
        if (phClean.replace(/[^\d]/g, "").length < 7) { setErrMsg("أدخل رقم هاتف المدير الصحيح مع رمز الدولة"); return; }
        if (pClean.length < 4) { setErrMsg("كلمة المرور يجب أن تكون 4 أحرف أو أرقام على الأقل"); return; }
        if (pClean !== confirmPass.trim()) { setErrMsg("كلمتا المرور غير متطابقتين"); return; }
        await AsyncStorage.setItem("masrofi_admin_lock_username", uClean).catch(() => {});
        await AsyncStorage.setItem("masrofi_admin_lock_password", pClean).catch(() => {});
        await AsyncStorage.setItem("masrofi_admin_lock_phone", phClean).catch(() => {});
        setSavedUser(uClean);
        setSavedPass(pClean);
        setSavedPhone(phClean);
        setInputPass("");
        setConfirmPass("");
        setUnlocked(true);
        return;
      }

      if (changingPass) {
        if (inputOtp.trim() !== otpCode) { setErrMsg("كود التحقق المرسل إلى هاتفك غير صحيح"); return; }
        if (pClean.length < 4) { setErrMsg("كلمة المرور الجديدة يجب أن تكون 4 أحرف على الأقل"); return; }
        if (pClean !== confirmPass.trim()) { setErrMsg("كلمتا المرور غير متطابقتين"); return; }
        await AsyncStorage.setItem("masrofi_admin_lock_password", pClean).catch(() => {});
        if (phClean.replace(/[^\d]/g, "").length >= 7) {
          await AsyncStorage.setItem("masrofi_admin_lock_phone", phClean).catch(() => {});
          setSavedPhone(phClean);
        }
        setSavedPass(pClean);
        setInputPass("");
        setConfirmPass("");
        setInputOtp("");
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
            {isFirstSetup ? "إعداد حساب الإدارة" : changingPass ? "تغيير كلمة مرور الإدارة" : "تسجيل دخول الإدارة"}
          </Text>
          <Text style={{ color: "#A3B8B0", fontSize: 13, textAlign: "center", marginBottom: 18 }}>
            {isFirstSetup
              ? "أدخل اسم المستخدم، رقم هاتف المدير لاستلام كود التحقق، وكلمة المرور"
              : changingPass
              ? `تم إرسال كود التحقق إلى رقم المدير (${savedPhone}) عبر واتساب`
              : "أدخل اسم المستخدم وكلمة المرور للمتابعة"}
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

          {(isFirstSetup || changingPass) && (
            <TextInput
              value={inputPhone}
              onChangeText={setInputPhone}
              placeholder={isFirstSetup ? "رقم هاتف المدير (مثل 96170123456)" : `تحديث رقم الهاتف (الحالي: ${savedPhone})`}
              placeholderTextColor="#6E857D"
              keyboardType="phone-pad"
              style={{ backgroundColor: "#0B1612", color: "#FFFFFF", borderWidth: 1, borderColor: "#2E5446", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, textAlign: "right", marginBottom: 12 }}
            />
          )}

          {changingPass && (
            <>
              <TextInput
                value={inputOtp}
                onChangeText={setInputOtp}
                placeholder="أدخل كود التحقق (6 أرقام)"
                placeholderTextColor="#6E857D"
                keyboardType="number-pad"
                style={{ backgroundColor: "#0B1612", color: "#D4AF37", fontWeight: "800", borderWidth: 1, borderColor: "#D4AF37", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, textAlign: "center", marginBottom: 10 }}
              />
              <Pressable onPress={startPasswordChange} style={{ marginBottom: 12, alignItems: "center" }}>
                <Text style={{ color: "#4AD295", fontSize: 12, fontWeight: "700" }}>إعادة إرسال الكود إلى واتساب المدير</Text>
              </Pressable>
            </>
          )}

          <TextInput
            value={inputPass}
            onChangeText={setInputPass}
            placeholder={changingPass ? "كلمة المرور الجديدة" : "كلمة المرور"}
            placeholderTextColor="#6E857D"
            secureTextEntry
            style={{ backgroundColor: "#0B1612", color: "#FFFFFF", borderWidth: 1, borderColor: "#2E5446", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, textAlign: "right", marginBottom: 12 }}
          />

          {(isFirstSetup || changingPass) && (
            <TextInput
              value={confirmPass}
              onChangeText={setConfirmPass}
              placeholder="تأكيد كلمة المرور"
              placeholderTextColor="#6E857D"
              secureTextEntry
              style={{ backgroundColor: "#0B1612", color: "#FFFFFF", borderWidth: 1, borderColor: "#2E5446", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, textAlign: "right", marginBottom: 12 }}
            />
          )}

          {errMsg ? <Text style={{ color: "#FF7A7A", fontSize: 13, textAlign: "center", marginBottom: 10 }}>{errMsg}</Text> : null}

          <Pressable onPress={handleAction} style={{ backgroundColor: "#1F7A54", borderRadius: 12, paddingVertical: 13, alignItems: "center" }}>
            <Text style={{ color: "#FFFFFF", fontSize: 15, fontWeight: "800" }}>
              {isFirstSetup ? "حفظ والدخول" : changingPass ? "تأكيد الكود وتغيير كلمة المرور" : "دخول الإدارة"}
            </Text>
          </Pressable>

          {!isFirstSetup && !changingPass && (
            <Pressable onPress={startPasswordChange} style={{ marginTop: 14, alignItems: "center", paddingVertical: 6 }}>
              <Text style={{ color: "#D4AF37", fontSize: 13, fontWeight: "700" }}>نسيت / تغيير كلمة المرور (إرسال كود للهاتف)</Text>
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
      <View style={{ backgroundColor: "#0F2019", paddingVertical: 8, paddingHorizontal: 16, borderTopWidth: 1, borderTopColor: "#224035", flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: "#A3B8B0", fontSize: 12 }}>هاتف المدير: {savedPhone}</Text>
        <Pressable onPress={startPasswordChange} style={{ backgroundColor: "#183328", borderWidth: 1, borderColor: "#2E5A49", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 }}>
          <Text style={{ color: "#D4AF37", fontSize: 12, fontWeight: "700" }}>تغيير كلمة المرور بكود تحقق</Text>
        </Pressable>
      </View>
    </View>
  );
}
