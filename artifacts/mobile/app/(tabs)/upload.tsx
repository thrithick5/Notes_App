import { Feather } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import React, { useState } from "react";
import {
  ActionSheetIOS,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

interface PickedFile {
  name: string;
  size: string;
  uri?: string;
  type: "pdf" | "image";
}

export default function UploadScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, uploadNote, departments, subjectsByDept } = useApp();

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [dept, setDept] = useState(user?.department || "CSE");
  const [sem, setSem] = useState(user?.semester || 1);
  const [description, setDescription] = useState("");
  const [fileType, setFileType] = useState<"pdf" | "image">("pdf");
  const [pickedFile, setPickedFile] = useState<PickedFile | null>(null);
  const [showDeptPicker, setShowDeptPicker] = useState(false);
  const [showSubjectPicker, setShowSubjectPicker] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);

  const subjects = subjectsByDept[dept] ?? [];

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const pickPDF = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/pdf",
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.length) return;
      const asset = result.assets[0];
      setPickedFile({
        name: asset.name,
        size: asset.size ? formatBytes(asset.size) : "Unknown",
        uri: asset.uri,
        type: "pdf",
      });
      if (!title.trim()) setTitle(asset.name.replace(/\.pdf$/i, ""));
    } catch {
      Alert.alert("Error", "Could not pick the file. Please try again.");
    }
  };

  const pickImage = async (useCamera: boolean) => {
    try {
      let result: ImagePicker.ImagePickerResult;
      if (useCamera) {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== "granted") {
          Alert.alert("Permission Required", "Camera access is needed to take photos of your notes.");
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.85,
          allowsEditing: true,
        });
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== "granted") {
          Alert.alert("Permission Required", "Photo library access is needed to pick images.");
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.85,
          allowsEditing: true,
        });
      }
      if (result.canceled || !result.assets?.length) return;
      const asset = result.assets[0];
      const sizeStr = asset.fileSize ? formatBytes(asset.fileSize) : "~2 MB";
      const fileName = asset.fileName ?? `photo_${Date.now()}.jpg`;
      setPickedFile({ name: fileName, size: sizeStr, uri: asset.uri, type: "image" });
      if (!title.trim()) setTitle(fileName.replace(/\.[^.]+$/, "").replace(/_/g, " "));
    } catch {
      Alert.alert("Error", "Could not pick the image. Please try again.");
    }
  };

  const handlePickImage = () => {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ["Cancel", "Take Photo", "Choose from Library"], cancelButtonIndex: 0 },
        (idx) => {
          if (idx === 1) pickImage(true);
          if (idx === 2) pickImage(false);
        },
      );
    } else {
      Alert.alert("Add Image", "Choose how to add your notes image", [
        { text: "Take Photo", onPress: () => pickImage(true) },
        { text: "Choose from Library", onPress: () => pickImage(false) },
        { text: "Cancel", style: "cancel" },
      ]);
    }
  };

  const handleFilePick = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (fileType === "pdf") {
      pickPDF();
    } else {
      handlePickImage();
    }
  };

  const handleUpload = async () => {
    if (!title.trim() || !subject || !dept) {
      Alert.alert("Missing Info", "Please fill in the title, subject, and department.");
      return;
    }
    if (!pickedFile) {
      Alert.alert("No File", `Please ${fileType === "pdf" ? "pick a PDF file" : "add an image"} first.`);
      return;
    }
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setUploading(true);
    try {
      await uploadNote({
        title: title.trim(),
        subject,
        department: dept,
        semester: sem,
        description: description.trim() || `Notes for ${subject} - Semester ${sem}`,
        fileType,
        size: pickedFile.size,
        tags: [dept, `Sem ${sem}`, subject],
      });
      setSuccess(true);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTimeout(() => {
        setSuccess(false);
        setTitle("");
        setSubject("");
        setDescription("");
        setPickedFile(null);
      }, 2500);
    } finally {
      setUploading(false);
    }
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={[styles.header, { paddingTop: topPad + 16, borderBottomColor: colors.border }]}>
        <Text style={[styles.heading, { color: colors.foreground }]}>Upload Notes</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>Share your notes with fellow students</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: 100 + bottomPad }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {success && (
          <View style={[styles.successBanner, { backgroundColor: colors.successBg }]}>
            <Feather name="check-circle" size={20} color={colors.success} />
            <Text style={[styles.successText, { color: colors.success }]}>Notes uploaded successfully!</Text>
          </View>
        )}

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>File Type</Text>
          <View style={styles.fileTypeRow}>
            {(["pdf", "image"] as const).map((type) => (
              <Pressable
                key={type}
                style={[
                  styles.fileTypeChip,
                  {
                    backgroundColor: fileType === type ? colors.primary : colors.input,
                    borderColor: fileType === type ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => { setFileType(type); setPickedFile(null); }}
              >
                <Feather
                  name={type === "pdf" ? "file-text" : "image"}
                  size={16}
                  color={fileType === type ? colors.primaryForeground : colors.mutedForeground}
                />
                <Text style={[styles.fileTypeText, { color: fileType === type ? colors.primaryForeground : colors.foreground }]}>
                  {type.toUpperCase()}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            {fileType === "pdf" ? "PDF File" : "Image"}
          </Text>

          {pickedFile ? (
            <View style={[styles.filePreview, { borderColor: colors.border, backgroundColor: colors.card }]}>
              {fileType === "image" && pickedFile.uri ? (
                <Image source={{ uri: pickedFile.uri }} style={styles.imagePreview} resizeMode="cover" />
              ) : (
                <View style={[styles.pdfIconWrap, { backgroundColor: colors.accent }]}>
                  <Feather name="file-text" size={28} color={colors.primary} />
                </View>
              )}
              <View style={styles.fileInfo}>
                <Text style={[styles.fileName, { color: colors.foreground }]} numberOfLines={2}>{pickedFile.name}</Text>
                <Text style={[styles.fileSize, { color: colors.mutedForeground }]}>{pickedFile.size}</Text>
              </View>
              <Pressable onPress={() => setPickedFile(null)} style={styles.removeFile}>
                <Feather name="x" size={18} color={colors.mutedForeground} />
              </Pressable>
            </View>
          ) : (
            <Pressable
              style={[styles.filePicker, { borderColor: colors.border, backgroundColor: colors.input }]}
              onPress={handleFilePick}
            >
              <View style={[styles.filePickerIcon, { backgroundColor: colors.accent }]}>
                <Feather
                  name={fileType === "pdf" ? "file-plus" : "camera"}
                  size={22}
                  color={colors.primary}
                />
              </View>
              <Text style={[styles.filePickerTitle, { color: colors.foreground }]}>
                {fileType === "pdf" ? "Pick a PDF file" : "Add a photo"}
              </Text>
              <Text style={[styles.filePickerSub, { color: colors.mutedForeground }]}>
                {fileType === "pdf"
                  ? "Tap to browse and select your PDF"
                  : "Take a photo or choose from gallery"}
              </Text>
            </Pressable>
          )}

          {fileType === "image" && !pickedFile && (
            <View style={styles.imageActions}>
              <Pressable
                style={[styles.imageActionBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
                onPress={() => pickImage(true)}
              >
                <Feather name="camera" size={16} color={colors.primary} />
                <Text style={[styles.imageActionText, { color: colors.foreground }]}>Camera</Text>
              </Pressable>
              <Pressable
                style={[styles.imageActionBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
                onPress={() => pickImage(false)}
              >
                <Feather name="image" size={16} color={colors.primary} />
                <Text style={[styles.imageActionText, { color: colors.foreground }]}>Gallery</Text>
              </Pressable>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Title</Text>
          <View style={[styles.inputWrap, { borderColor: colors.border, backgroundColor: colors.input }]}>
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              value={title}
              onChangeText={setTitle}
              placeholder="E.g. Data Structures Complete Notes"
              placeholderTextColor={colors.mutedForeground}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Department</Text>
          <Pressable
            style={[styles.inputWrap, { borderColor: colors.border, backgroundColor: colors.input }]}
            onPress={() => { setShowDeptPicker(!showDeptPicker); setShowSubjectPicker(false); }}
          >
            <Text style={[styles.input, { color: colors.foreground }]}>{dept}</Text>
            <Feather name={showDeptPicker ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} />
          </Pressable>
          {showDeptPicker && (
            <View style={[styles.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {departments.map((d) => (
                <Pressable
                  key={d}
                  style={[styles.dropdownItem, { borderBottomColor: colors.border }]}
                  onPress={() => { setDept(d); setSubject(""); setShowDeptPicker(false); }}
                >
                  <Text style={[styles.dropdownText, { color: d === dept ? colors.primary : colors.foreground }]}>{d}</Text>
                  {d === dept && <Feather name="check" size={14} color={colors.primary} />}
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Subject</Text>
          <Pressable
            style={[styles.inputWrap, { borderColor: colors.border, backgroundColor: colors.input }]}
            onPress={() => { setShowSubjectPicker(!showSubjectPicker); setShowDeptPicker(false); }}
          >
            <Text style={[styles.input, { color: subject ? colors.foreground : colors.mutedForeground }]}>
              {subject || "Select subject"}
            </Text>
            <Feather name={showSubjectPicker ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} />
          </Pressable>
          {showSubjectPicker && (
            <View style={[styles.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {subjects.map((s) => (
                <Pressable
                  key={s}
                  style={[styles.dropdownItem, { borderBottomColor: colors.border }]}
                  onPress={() => { setSubject(s); setShowSubjectPicker(false); }}
                >
                  <Text style={[styles.dropdownText, { color: s === subject ? colors.primary : colors.foreground }]}>{s}</Text>
                  {s === subject && <Feather name="check" size={14} color={colors.primary} />}
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Semester</Text>
          <View style={styles.semRow}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <Pressable
                key={s}
                style={[
                  styles.semChip,
                  {
                    backgroundColor: sem === s ? colors.primary : colors.input,
                    borderColor: sem === s ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => setSem(s)}
              >
                <Text style={[styles.semText, { color: sem === s ? colors.primaryForeground : colors.foreground }]}>{s}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Description (optional)</Text>
          <View style={[styles.textareaWrap, { borderColor: colors.border, backgroundColor: colors.input }]}>
            <TextInput
              style={[styles.textarea, { color: colors.foreground }]}
              value={description}
              onChangeText={setDescription}
              placeholder="What does this note cover?"
              placeholderTextColor={colors.mutedForeground}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>
        </View>

        <Pressable
          style={[styles.uploadBtn, { backgroundColor: uploading || success ? colors.secondary : colors.primary }]}
          onPress={handleUpload}
          disabled={uploading || success}
        >
          {uploading ? (
            <Text style={[styles.uploadBtnText, { color: colors.mutedForeground }]}>Uploading...</Text>
          ) : success ? (
            <>
              <Feather name="check" size={18} color={colors.success} />
              <Text style={[styles.uploadBtnText, { color: colors.success }]}>Uploaded!</Text>
            </>
          ) : (
            <>
              <Feather name="upload-cloud" size={18} color={colors.primaryForeground} />
              <Text style={[styles.uploadBtnText, { color: colors.primaryForeground }]}>Upload Notes</Text>
            </>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 18, paddingBottom: 14, borderBottomWidth: 1 },
  heading: { fontSize: 26, fontFamily: "Inter_700Bold", marginBottom: 4 },
  subtitle: { fontSize: 13, fontFamily: "Inter_400Regular" },
  scroll: { paddingHorizontal: 18, paddingTop: 20, gap: 18 },
  section: { gap: 8 },
  sectionLabel: { fontSize: 12, fontFamily: "Inter_500Medium", textTransform: "uppercase", letterSpacing: 0.5 },
  fileTypeRow: { flexDirection: "row", gap: 10 },
  fileTypeChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  fileTypeText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  filePicker: {
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: "dashed",
    padding: 24,
    alignItems: "center",
    gap: 8,
  },
  filePickerIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  filePickerTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  filePickerSub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
  filePreview: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 12,
  },
  imagePreview: { width: 60, height: 60, borderRadius: 10 },
  pdfIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  fileInfo: { flex: 1 },
  fileName: { fontSize: 14, fontFamily: "Inter_500Medium", lineHeight: 20 },
  fileSize: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  removeFile: { padding: 4 },
  imageActions: { flexDirection: "row", gap: 10 },
  imageActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  imageActionText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 50,
    gap: 10,
  },
  input: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  dropdown: { borderRadius: 12, borderWidth: 1, overflow: "hidden", marginTop: 4 },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  dropdownText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  semRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  semChip: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  semText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  textareaWrap: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, minHeight: 80 },
  textarea: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  uploadBtn: {
    height: 52,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  uploadBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  successBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 12,
  },
  successText: { fontSize: 14, fontFamily: "Inter_500Medium" },
});
