import { useEffect, useState } from "react";
import Cropper from "react-easy-crop";
import { Button } from "../../components/ui/Button.jsx";
import { ProfileSection } from "./ProfileSection.jsx";

export function AvatarEditor({ user, changeAvatar }) {
  const [selection, setSelection] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => () => {
    if (selection) URL.revokeObjectURL(selection.url);
  }, [selection]);

  function select(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setSelection(null);
    if (file.size > 5 * 1024 * 1024) return setMessage("A foto deve ter até 5 MB.");
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setArea(null);
    setMessage("");
    setSelection({ file, url: URL.createObjectURL(file) });
  }

  async function save(remove = false) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const body = remove ? null : new FormData();
      if (body) {
        body.append("avatar", selection.file);
        body.append("crop", JSON.stringify(area));
      }
      await changeAvatar(body);
      setSelection(null);
      setMessage(remove ? "Foto removida." : "Foto salva.");
    } catch (error) { setMessage(error.message || "Não foi possível atualizar a foto."); }
    finally { setBusy(false); }
  }

  return <ProfileSection title="Foto de perfil" description="Use uma imagem JPEG, PNG ou WebP de até 5 MB.">
    <fieldset className="avatar-editor" disabled={busy} aria-busy={busy}>
      <label>{user.avatarVersion ? "Substituir foto" : "Adicionar foto"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={select} /></label>
      {selection && <>
        <small>Arraste a foto ou use as setas para ajustar o recorte.</small>
        <div className="avatar-editor__crop"><Cropper key={selection.url} image={selection.url} aspect={1}
          crop={crop} zoom={zoom} onCropChange={setCrop} onZoomChange={setZoom}
          onCropComplete={(_, pixels) => setArea(pixels)}
          mediaProps={{ onError: () => { setSelection(null); setMessage("Não foi possível abrir a imagem."); } }} /></div>
        <label>Zoom<input type="range" min="1" max="3" step="0.05" value={zoom} onChange={e => setZoom(Number(e.target.value))} /></label>
        <div className="avatar-editor__actions"><Button type="button" disabled={!area} onClick={() => save()}>Salvar foto</Button>
          <Button type="button" variant="ghost" onClick={() => setSelection(null)}>Cancelar</Button></div>
      </>}
      {!selection && user.avatarVersion && <Button type="button" variant="ghost" onClick={() => save(true)}>Remover foto</Button>}
      {message && <span role="status">{message}</span>}
    </fieldset>
  </ProfileSection>;
}
