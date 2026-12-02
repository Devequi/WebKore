import { useEffect, useState } from "react";
import { api } from "../../services/api.js";

function AvatarImage({ id, fallback }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl;
    api.avatar(id, controller.signal).then(blob => {
      if (controller.signal.aborted) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    }).catch(() => {});
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id]);
  return url ? <img src={url} alt="" onError={() => setUrl(null)} /> : fallback;
}

export function Avatar({ user, size = "md" }) {
  const initials = user.photo || user.name?.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase() || "?";
  return <div className={`avatar avatar--${size}`} role="img" aria-label={user.name}>
    {user.avatarVersion ? <AvatarImage key={`${user.id}-${user.avatarVersion}`} id={user.id} fallback={initials} /> : initials}
  </div>;
}
