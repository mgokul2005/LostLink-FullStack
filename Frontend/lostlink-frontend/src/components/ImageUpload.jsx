import { useState } from "react";
import { api } from "../api";

export default function ImageUpload({ value, onChange }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleUpload(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Please choose an image smaller than 5 MB.");
      return;
    }

    setUploading(true);
    setError("");

    try {
      const data = await api.upload(file);

      if (!data?.imageUrl) {
        throw new Error("The server response did not include imageUrl.");
      }

      onChange(data.imageUrl);
    } catch (err) {
      setError(err.message || "Could not upload the image.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  return (
    <div className="upload-area">
      <label className="upload-label" htmlFor="item-photo">
        <span className="upload-icon">＋</span>

        <span>
          <strong>{uploading ? "Uploading photo..." : "Choose item photo"}</strong>
          <small>JPG, PNG or WEBP · Maximum 5 MB</small>
        </span>
      </label>

      <input
        id="item-photo"
        type="file"
        accept="image/*"
        onChange={handleUpload}
        disabled={uploading}
      />

      {error && <p className="form-error">{error}</p>}

      {value && (
        <div className="image-preview">
          <img src={value} alt="Uploaded item" />

          <button type="button" className="text-button" onClick={() => onChange("")}>
            Remove photo
          </button>
        </div>
      )}
    </div>
  );
}
