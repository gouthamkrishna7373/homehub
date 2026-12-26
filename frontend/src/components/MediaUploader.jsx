import { ImagePlus, Trash2, Video } from "lucide-react";

export default function MediaUploader({ label, accept, files, setFiles, kind }) {
  const isImage = kind === "image";
  const addFiles = (event) => {
    const selected = Array.from(event.target.files || []);
    setFiles((current) => [...current, ...selected].slice(0, isImage ? 5 : 3));
  };
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold">{label}</label>
      <label className="flex cursor-pointer items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-300 p-6 hover:border-orange">
        {isImage ? <ImagePlus/> : <Video/>}
        <span>Choose from device gallery</span>
        <input className="hidden" type="file" accept={accept} multiple={isImage} onChange={addFiles} />
      </label>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {files.map((file, index) => (
          <div key={`${file.name}-${index}`} className="relative overflow-hidden rounded-xl border bg-white">
            {isImage
              ? <img src={URL.createObjectURL(file)} alt="Preview" className="h-40 w-full object-cover"/>
              : <video src={URL.createObjectURL(file)} controls className="h-40 w-full object-cover"/>}
            <button type="button" onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}
              className="absolute right-2 top-2 rounded-full bg-white p-2 text-red-600 shadow" aria-label="Remove file">
              <Trash2 size={16}/>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
