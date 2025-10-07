import { defaultImageUrl } from "../../../config";

const Avatar = ({ src, size = 40, onClick }) => {
  // if (src === undefined || src === null) {
  src = defaultImageUrl;
  // }
  return (
    <img
      src={src}
      alt="User Avatar"
      onClick={onClick}
      className="
      object-cover rounded-full border-2
      hover:opacity-75 active:opacity-80 cursor-pointer
    "
      style={{ width: size, height: size }}
    />
  );
}

export default Avatar;