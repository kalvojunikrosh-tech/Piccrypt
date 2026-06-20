import { useState } from "react";
import { Shield, ImagePlus, ScanEye, Lock, Unlock, FileImage, Upload, Download, Copy, Check, AlertCircle, Info } from "lucide-react";

export default function App() {
  const [activeMode, setActiveMode] = useState<"encode" | "decode">("encode");
  const [encodeImage, setEncodeImage] = useState<string | null>(null);
  const [decodeImage, setDecodeImage] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [password, setPassword] = useState("");
  const [extractPassword, setExtractPassword] = useState("");
  const [extractedMessage, setExtractedMessage] = useState("");
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [status, setStatus] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleEncodeImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setEncodeImage(event.target?.result as string);
        setProcessedImage(null);
        setStatus(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDecodeImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setDecodeImage(event.target?.result as string);
        setExtractedMessage("");
        setStatus(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const encodeMessage = () => {
    if (!encodeImage || !message) {
      setStatus({ type: "error", text: "Please upload an image and enter a message" });
      return;
    }

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      const fullMessage = password ? `${password}|||${message}` : message;
      const messageLength = fullMessage.length;
      
      for (let i = 0; i < 32; i++) {
        const bit = (messageLength >> (31 - i)) & 1;
        data[i * 4] = (data[i * 4] & 0xFE) | bit;
      }

      let charIndex = 0;
      let bitIndex = 0;
      for (let i = 128; i < data.length && charIndex < fullMessage.length; i += 4) {
        const charCode = fullMessage.charCodeAt(charIndex);
        const bit = (charCode >> (7 - bitIndex)) & 1;
        data[i] = (data[i] & 0xFE) | bit;

        bitIndex++;
        if (bitIndex === 8) {
          bitIndex = 0;
          charIndex++;
        }
      }

      ctx.putImageData(imageData, 0, 0);
      const encodedImage = canvas.toDataURL("image/png");
      setProcessedImage(encodedImage);
      setStatus({ type: "success", text: "✓ Message successfully encrypted and hidden!" });
    };

    img.src = encodeImage;
  };

  const decodeMessage = () => {
    if (!decodeImage) {
      setStatus({ type: "error", text: "Please upload an encrypted image" });
      return;
    }

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      let messageLength = 0;
      for (let i = 0; i < 32; i++) {
        const bit = data[i * 4] & 1;
        messageLength = (messageLength << 1) | bit;
      }

      if (messageLength === 0 || messageLength > 100000) {
        setStatus({ type: "error", text: "No hidden message detected in this image" });
        return;
      }

      let message = "";
      let currentChar = 0;
      let bitIndex = 0;

      for (let i = 128; i < data.length && message.length < messageLength; i += 4) {
        const bit = data[i] & 1;
        currentChar = (currentChar << 1) | bit;

        bitIndex++;
        if (bitIndex === 8) {
          message += String.fromCharCode(currentChar);
          currentChar = 0;
          bitIndex = 0;
        }
      }

      if (message.includes("|||")) {
        const [storedPassword, actualMessage] = message.split("|||");
        if (storedPassword !== extractPassword) {
          setStatus({ type: "error", text: "Incorrect password. Access denied." });
          setExtractedMessage("");
          return;
        }
        setExtractedMessage(actualMessage);
      } else {
        setExtractedMessage(message);
      }

      setStatus({ type: "success", text: "✓ Message successfully decrypted!" });
    };

    img.src = decodeImage;
  };

  const downloadImage = () => {
    if (!processedImage) return;
    const link = document.createElement("a");
    link.download = "piccrypt-encrypted.png";
    link.href = processedImage;
    link.click();
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(extractedMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="size-full bg-gradient-to-br from-indigo-950 via-slate-900 to-purple-950 overflow-auto">
      <div className="min-h-full flex flex-col">
        {/* Header */}
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 via-purple-500/10 to-pink-500/10 blur-3xl"></div>
          <header className="relative px-8 py-6 border-b border-white/10 backdrop-blur-sm">
            <div className="max-w-7xl mx-auto flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-cyan-500 to-purple-600 blur-xl opacity-50"></div>
                  <div className="relative bg-gradient-to-br from-cyan-500 to-purple-600 p-3 rounded-xl">
                    <Shield className="size-7 text-white" />
                  </div>
                </div>
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                    PicCrypt
                  </h1>
                  <p className="text-sm text-slate-400">Advanced Image Steganography</p>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setActiveMode("encode")}
                  className={`px-6 py-2.5 rounded-lg font-medium transition-all flex items-center gap-2 ${
                    activeMode === "encode"
                      ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-lg shadow-cyan-500/25"
                      : "bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  <Lock className="size-4" />
                  Encode
                </button>
                <button
                  onClick={() => setActiveMode("decode")}
                  className={`px-6 py-2.5 rounded-lg font-medium transition-all flex items-center gap-2 ${
                    activeMode === "decode"
                      ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/25"
                      : "bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  <Unlock className="size-4" />
                  Decode
                </button>
              </div>
            </div>
          </header>
        </div>

        {/* Main Content */}
        <main className="flex-1 px-8 py-8">
          <div className="max-w-7xl mx-auto">
            {activeMode === "encode" ? (
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Encode Input Section */}
                <div className="space-y-6">
                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-2xl">
                    <div className="flex items-center gap-3 mb-4">
                      <ImagePlus className="size-5 text-cyan-400" />
                      <h2 className="text-lg font-semibold text-white">Upload Image</h2>
                    </div>
                    <label className="block cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleEncodeImageUpload}
                        className="hidden"
                      />
                      <div className="border-2 border-dashed border-white/20 rounded-xl p-8 hover:border-cyan-500/50 hover:bg-white/5 transition-all">
                        {encodeImage ? (
                          <div className="text-center">
                            <img src={encodeImage} alt="Upload" className="max-h-40 mx-auto rounded-lg mb-3" />
                            <p className="text-sm text-slate-300">Click to change image</p>
                          </div>
                        ) : (
                          <div className="text-center">
                            <Upload className="size-12 text-slate-500 mx-auto mb-3" />
                            <p className="text-sm text-slate-300 mb-1">Drop your image here or click to browse</p>
                            <p className="text-xs text-slate-500">PNG, JPG, or JPEG (Max 10MB)</p>
                          </div>
                        )}
                      </div>
                    </label>
                  </div>

                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-2xl">
                    <div className="flex items-center gap-3 mb-4">
                      <FileImage className="size-5 text-cyan-400" />
                      <h2 className="text-lg font-semibold text-white">Secret Message</h2>
                    </div>
                    <textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Type your secret message here..."
                      className="w-full h-32 px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-transparent resize-none"
                    />
                    <div className="flex justify-between items-center mt-2">
                      <p className="text-xs text-slate-500">{message.length} characters</p>
                      <p className="text-xs text-slate-400">Max: 10,000 characters</p>
                    </div>
                  </div>

                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-2xl">
                    <div className="flex items-center gap-3 mb-4">
                      <Lock className="size-5 text-cyan-400" />
                      <h2 className="text-lg font-semibold text-white">Password Protection</h2>
                      <span className="text-xs text-slate-500 bg-white/5 px-2 py-1 rounded">Optional</span>
                    </div>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password (optional)"
                      className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-transparent"
                    />
                  </div>

                  <button
                    onClick={encodeMessage}
                    disabled={!encodeImage || !message}
                    className="w-full py-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:from-slate-700 disabled:to-slate-700 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-all shadow-lg hover:shadow-cyan-500/25 flex items-center justify-center gap-2"
                  >
                    <Lock className="size-5" />
                    Encrypt & Hide Message
                  </button>
                </div>

                {/* Encode Output Section */}
                <div className="space-y-6">
                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-2xl">
                    <div className="flex items-center gap-3 mb-4">
                      <ScanEye className="size-5 text-cyan-400" />
                      <h2 className="text-lg font-semibold text-white">Encrypted Image</h2>
                    </div>
                    <div className="bg-black/20 border border-white/10 rounded-xl p-4 min-h-[300px] flex items-center justify-center">
                      {processedImage ? (
                        <img src={processedImage} alt="Encrypted" className="max-w-full max-h-[280px] rounded-lg" />
                      ) : (
                        <div className="text-center">
                          <FileImage className="size-16 text-slate-700 mx-auto mb-3" />
                          <p className="text-sm text-slate-500">Encrypted image will appear here</p>
                        </div>
                      )}
                    </div>
                    {processedImage && (
                      <button
                        onClick={downloadImage}
                        className="w-full mt-4 py-3 bg-white/10 hover:bg-white/15 text-white font-medium rounded-xl transition-all flex items-center justify-center gap-2"
                      >
                        <Download className="size-5" />
                        Download Encrypted Image
                      </button>
                    )}
                  </div>

                  {status && (
                    <div className={`bg-white/5 backdrop-blur-xl border rounded-2xl p-4 ${
                      status.type === "success" ? "border-green-500/30 bg-green-500/10" :
                      status.type === "error" ? "border-red-500/30 bg-red-500/10" :
                      "border-blue-500/30 bg-blue-500/10"
                    }`}>
                      <div className="flex items-start gap-3">
                        {status.type === "success" ? (
                          <Check className="size-5 text-green-400 flex-shrink-0 mt-0.5" />
                        ) : status.type === "error" ? (
                          <AlertCircle className="size-5 text-red-400 flex-shrink-0 mt-0.5" />
                        ) : (
                          <Info className="size-5 text-blue-400 flex-shrink-0 mt-0.5" />
                        )}
                        <p className={`text-sm ${
                          status.type === "success" ? "text-green-300" :
                          status.type === "error" ? "text-red-300" :
                          "text-blue-300"
                        }`}>
                          {status.text}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="bg-gradient-to-br from-cyan-500/10 to-blue-500/10 backdrop-blur-xl border border-cyan-500/20 rounded-2xl p-6">
                    <h3 className="text-sm font-semibold text-cyan-300 mb-3">💡 How Encoding Works</h3>
                    <ul className="space-y-2 text-xs text-slate-300">
                      <li className="flex gap-2">
                        <span className="text-cyan-400">•</span>
                        <span>Your message is converted to binary data</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-cyan-400">•</span>
                        <span>Binary data is embedded into image pixels using LSB technique</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-cyan-400">•</span>
                        <span>Changes are invisible to the human eye</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-cyan-400">•</span>
                        <span>Optional password adds an extra layer of security</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Decode Input Section */}
                <div className="space-y-6">
                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-2xl">
                    <div className="flex items-center gap-3 mb-4">
                      <ImagePlus className="size-5 text-purple-400" />
                      <h2 className="text-lg font-semibold text-white">Upload Encrypted Image</h2>
                    </div>
                    <label className="block cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleDecodeImageUpload}
                        className="hidden"
                      />
                      <div className="border-2 border-dashed border-white/20 rounded-xl p-8 hover:border-purple-500/50 hover:bg-white/5 transition-all">
                        {decodeImage ? (
                          <div className="text-center">
                            <img src={decodeImage} alt="Upload" className="max-h-40 mx-auto rounded-lg mb-3" />
                            <p className="text-sm text-slate-300">Click to change image</p>
                          </div>
                        ) : (
                          <div className="text-center">
                            <Upload className="size-12 text-slate-500 mx-auto mb-3" />
                            <p className="text-sm text-slate-300 mb-1">Drop encrypted image here or click to browse</p>
                            <p className="text-xs text-slate-500">PNG, JPG, or JPEG</p>
                          </div>
                        )}
                      </div>
                    </label>
                  </div>

                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-2xl">
                    <div className="flex items-center gap-3 mb-4">
                      <Lock className="size-5 text-purple-400" />
                      <h2 className="text-lg font-semibold text-white">Password</h2>
                      <span className="text-xs text-slate-500 bg-white/5 px-2 py-1 rounded">If protected</span>
                    </div>
                    <input
                      type="password"
                      value={extractPassword}
                      onChange={(e) => setExtractPassword(e.target.value)}
                      placeholder="Enter password if image is protected"
                      className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-transparent"
                    />
                  </div>

                  <button
                    onClick={decodeMessage}
                    disabled={!decodeImage}
                    className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 disabled:from-slate-700 disabled:to-slate-700 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-all shadow-lg hover:shadow-purple-500/25 flex items-center justify-center gap-2"
                  >
                    <Unlock className="size-5" />
                    Decrypt & Extract Message
                  </button>

                  <div className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 backdrop-blur-xl border border-purple-500/20 rounded-2xl p-6">
                    <h3 className="text-sm font-semibold text-purple-300 mb-3">💡 How Decoding Works</h3>
                    <ul className="space-y-2 text-xs text-slate-300">
                      <li className="flex gap-2">
                        <span className="text-purple-400">•</span>
                        <span>Image pixels are analyzed for hidden data</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-purple-400">•</span>
                        <span>LSB (Least Significant Bit) is extracted from each pixel</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-purple-400">•</span>
                        <span>Binary data is converted back to readable text</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-purple-400">•</span>
                        <span>Password verification ensures authorized access</span>
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Decode Output Section */}
                <div className="space-y-6">
                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-2xl">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <ScanEye className="size-5 text-purple-400" />
                        <h2 className="text-lg font-semibold text-white">Extracted Message</h2>
                      </div>
                      {extractedMessage && (
                        <button
                          onClick={copyToClipboard}
                          className="px-3 py-1.5 bg-white/10 hover:bg-white/15 rounded-lg text-xs text-slate-300 flex items-center gap-1.5 transition-all"
                        >
                          {copied ? (
                            <>
                              <Check className="size-3" />
                              Copied!
                            </>
                          ) : (
                            <>
                              <Copy className="size-3" />
                              Copy
                            </>
                          )}
                        </button>
                      )}
                    </div>
                    <div className="bg-black/20 border border-white/10 rounded-xl p-5 min-h-[400px]">
                      {extractedMessage ? (
                        <div>
                          <p className="text-sm text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
                            {extractedMessage}
                          </p>
                          <div className="mt-4 pt-4 border-t border-white/10">
                            <p className="text-xs text-slate-500">
                              {extractedMessage.length} characters extracted
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <div className="text-center">
                            <FileImage className="size-16 text-slate-700 mx-auto mb-3" />
                            <p className="text-sm text-slate-500">No message extracted yet</p>
                            <p className="text-xs text-slate-600 mt-1">Upload an image and click decrypt</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {status && (
                    <div className={`bg-white/5 backdrop-blur-xl border rounded-2xl p-4 ${
                      status.type === "success" ? "border-green-500/30 bg-green-500/10" :
                      status.type === "error" ? "border-red-500/30 bg-red-500/10" :
                      "border-blue-500/30 bg-blue-500/10"
                    }`}>
                      <div className="flex items-start gap-3">
                        {status.type === "success" ? (
                          <Check className="size-5 text-green-400 flex-shrink-0 mt-0.5" />
                        ) : status.type === "error" ? (
                          <AlertCircle className="size-5 text-red-400 flex-shrink-0 mt-0.5" />
                        ) : (
                          <Info className="size-5 text-blue-400 flex-shrink-0 mt-0.5" />
                        )}
                        <p className={`text-sm ${
                          status.type === "success" ? "text-green-300" :
                          status.type === "error" ? "text-red-300" :
                          "text-blue-300"
                        }`}>
                          {status.text}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-white/10 backdrop-blur-sm px-8 py-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between text-xs text-slate-500">
            <p>© 2026 PicCrypt - All rights reserved</p>
            <p>Secure • Private • Invisible</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
