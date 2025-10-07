import { useState, useEffect } from "react";
import { serverUrl, defaultImageUrl } from "../../config";
import axios from "axios";

const Friend = ({ username }) => {
  const [affiliation, setAffiliation] = useState("");
  const [imageUrl, setImageUrl] = useState(defaultImageUrl);

  useEffect(() => {
    const getUserData = async () => {
      try {
        const response = await axios.get(
          `${serverUrl}/users/username/${username}`
        );
        if (!response.data.success) {
          return;
        }
        const user = response.data.user;
        setAffiliation(user.affiliation);
        setImageUrl(user.profile_photo_url);
      } catch (e) {
        console.log(e);
      }
    };
    getUserData();
  }, []);

  return (
    <div className="w-[200px] flex flex-row items-start gap-2 border-2 rounded-xl px-2 py-1">
      {/* Profile Picture */}
      <img
        src={imageUrl}
        alt="User Profile Picture"
        className="w-[75px] h-[75px] object-cover border-2 rounded-[50%] hover:opacity-50 active:opacity-75"
      />
      {/* User Info */}
      <div className="flex flex-col items-start gap-2">
        {/* Username */}
        <div className="text-2xl text-wrap break-all">{username}</div>
        {/* Affiliation */}
        <div className="text-xl text-wrap break-all">{affiliation}</div>
      </div>
    </div>
  );
};

export default Friend;
