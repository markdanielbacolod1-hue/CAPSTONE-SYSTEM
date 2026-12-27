import React, { useEffect, useState } from "react";
import { apiBlob } from "../lib/api";

function useRecipeAsset(recipeId, type) {
  const key = `${recipeId}:${type}`;
  const [asset, setAsset] = useState({ key: "", url: "", error: "" });

  useEffect(() => {
    let cancelled = false;
    let objectUrl = "";
    apiBlob(`/recipes/${recipeId}/files/${type}`)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setAsset({ key, url: objectUrl, error: "" });
      })
      .catch((error) => {
        if (!cancelled) setAsset({ key, url: "", error: error.message });
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [key, recipeId, type]);

  return asset.key === key ? asset : { key, url: "", error: "" };
}

export function ProtectedRecipeImage({ recipeId, alt, className }) {
  const { url, error } = useRecipeAsset(recipeId, "photo");
  if (!url) {
    return (
      <div
        className={`${className} grid place-items-center bg-[#fbd2dd] text-xs text-neutral-600`}
        role="img"
        aria-label={alt}
      >
        {error ? "Image unavailable" : "Loading image..."}
      </div>
    );
  }
  return <img src={url} alt={alt} className={className} />;
}

export function ProtectedRecipePdf({ recipeId, fileName }) {
  const { url, error } = useRecipeAsset(recipeId, "pdf");
  if (error) {
    return <span role="alert" className="text-xs font-bold text-[#a33]">Unable to load PDF: {error}</span>;
  }
  if (!url) return <span className="text-xs text-neutral-600">Loading PDF...</span>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      download={fileName}
      className="ml-auto flex items-center gap-2 self-center rounded-xl border-2 border-black px-4 py-2 text-xs font-black transition-colors duration-150 ease-out hover:bg-[#fff4f7]"
    >
      Recipe PDF
      <span className="hidden max-w-40 truncate font-normal text-neutral-600 sm:inline">
        {fileName}
      </span>
    </a>
  );
}
