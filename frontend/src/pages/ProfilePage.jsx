import { useState, useEffect, useRef } from "react";
import { useParams, Navigate } from "react-router-dom";
import { FaPencilAlt } from "react-icons/fa";
import NavigationHud from "../components/ui/NavigationHud.jsx";
import ActorSelector from "../components/ActorSelectorPopup.jsx";
import { serverUrl, defaultImageUrl } from "../../config.js";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

const ProfilePage = () => {
  // — core user fields —
  const [username, setUsername] = useState("Username");
  const [affiliation, setAffiliation] = useState("Affiliation");
  const [email, setEmail] = useState("Email@gmail.com");
  const [profilePicture, setProfilePicture] = useState(defaultImageUrl);

  // — hidden fields needed for updateUser —
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [birthday, setBirthday] = useState("");

  // — hashtags —
  const [hashtags, setHashtags] = useState([]);
  const [topHashtags, setTopHashtags] = useState([]);
  const [newHashtag, setNewHashtag] = useState("");
  const [hashtagError, setHashtagError] = useState("");

  // — associated actor —
  const [associatedActor, setAssociatedActor] = useState(null);
  const [isChangingActor, setIsChangingActor] = useState(false);
  const [selectedActor, setSelectedActor] = useState(null);

  // — password change —
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");

  // — permissions toggle —
  const [isEditing, setIsEditing] = useState(false);
  const [authorized, setAuthorized] = useState(true);
  const [isFriends, setIsFriends] = useState(false);

  // Refs to auto-resize the text-inputs:
  const usernameRef = useRef(null), usernameSpan = useRef(null);
  const affiliationRef = useRef(null), affiliationSpan = useRef(null);
  const emailRef = useRef(null), emailSpan = useRef(null);

  const { userId } = useAuth();

  useEffect(() => {
    if (!userId) return;

    const fetchAllData = async () => {
      try {
        const userResponse = await axios.get(`${serverUrl}/users/id/${userId}`,
          { withCredentials: true });
        if (!userResponse.data.success) return;

        const user = userResponse.data.user;
        setUsername(user.username);
        setAffiliation(user.affiliation);
        setEmail(user.email);
        setProfilePicture(user.profile_photo_url);
        setFirstName(user.first_name);
        setLastName(user.last_name);
        setBirthday(user.birthday);
        setAssociatedActor(user.actor_name);

        // fetch hashtags in parallel
        const [tagsRes, topTagsRes] = await Promise.all([
          axios.get(`${serverUrl}/hashtags/user/${userId}`,
            { withCredentials: true }),
          axios.get(`${serverUrl}/hashtags/top`,
            { withCredentials: true }),
        ]);
        if (tagsRes.data.success) {
          setHashtags(tagsRes.data.hashtags.map((h) => h.hashtag_text));
        }
        if (topTagsRes.data.success) {
          setTopHashtags(topTagsRes.data.hashtags);
        }

      } catch (e) {
        if (e.response?.status === 404) {
          setHashtags([]);
        }
        console.error("Error fetching profile data:", e);
      }
    };
    fetchAllData();
  }, [userId]);

  // resize inputs to fit text
  const resize = (input, span) => {
    if (input.current && span.current) {
      input.current.style.width = span.current.offsetWidth + 2 + "px";
    }
  }

  useEffect(() => resize(usernameRef, usernameSpan), [username, resize]);
  useEffect(() => resize(affiliationRef, affiliationSpan), [affiliation, resize]);
  useEffect(() => resize(emailRef, emailSpan), [email, resize]);

  // readOnly toggle
  useEffect(() => {
    [usernameRef, affiliationRef, emailRef].forEach((r) => {
      if (r.current) r.current.readOnly = !isEditing;
    });
  }, [isEditing]);

  // enable exiting the change actor / password popups
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsChangingActor(false);
        setSelectedActor(null);
        setIsChangingPassword(false);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);


  // add a new hashtag

  const addHashtag = async (overrideTag) => {
    const tag = (overrideTag || newHashtag).trim();
    if (tag.length < 2 || !tag.startsWith("#")) {
      return setHashtagError(
        !tag.startsWith("#")
          ? "Hashtags must start with '#'!"
          : "Hashtags must be at least two characters!"
      );
    }

    let hashtagId;
    console.log(tag);

    // 2. Try to look up existing hashtag
    try {
      const { data: lookup } = await axios.get(
        `${serverUrl}/hashtags/text/${encodeURIComponent(tag)}`
      );
      hashtagId = lookup.hashtag_id;
    } catch (err) {
      // If it wasn’t found, try to create it
      if (err.response?.status === 404) {
        try {
          const { data: createData } = await axios.post(
            `${serverUrl}/hashtags/`,
            { hashtagText: tag }
          );
          if (!createData.success) {
            throw new Error(createData.message || "Unable to create hashtag");
          }
          hashtagId = createData.hashtag_id;
        } catch (createErr) {
          setHashtagError(
            createErr.response?.data?.message ||
            createErr.message ||
            "Error creating hashtag"
          );
          return;
        }
      } else {
        // some other lookup error
        setHashtagError(
          err.response?.data?.message || err.message || "Error fetching hashtag"
        );
        return;
      }
    }


    // 3. Associate hashtag with user
    try {
      const { data: assocData } = await axios.post(
        `${serverUrl}/hashtags/user`,
        { userId, hashtagId }
      );
      if (!assocData.success) {
        throw new Error(assocData.message || "Couldn't associate tag");
      }

      // 4. On success: clear input & errors, refresh list
      setNewHashtag("");
      setHashtagError("");

      const { data: userTags } = await axios.get(
        `${serverUrl}/hashtags/user/${userId}`
      );
      if (userTags.success) {
        setHashtags(userTags.hashtags.map((h) => h.hashtag_text));
      }
    } catch (assocErr) {
      setHashtagError(
        assocErr.response?.data?.message ||
        assocErr.message ||
        "Error associating hashtag"
      );
      console.error(assocErr);
    }
  };

  // remove an existing hashtag

  const removeHashtag = async (tag) => {
    try {
      const { data: lookup } = await axios.get(
        `${serverUrl}/hashtags/text/${encodeURIComponent(tag)}`
      );
      if (!lookup.success) {
        setHashtagError(lookup.message);
        throw new Error(lookup.message);
      }

      const { data: deleteData } = await axios.delete(
        `${serverUrl}/hashtags/user`,
        {
          data: {
            userId,
            hashtagId: lookup.hashtag_id,
          }
        }
      );

      if (!deleteData.success) {
        setHashtagError(deleteData.message);
        throw new Error("Deleting tag failed");
      }

      const { data } = await axios.get(`${serverUrl}/hashtags/user/${userId}`);
      if (data.success) setHashtags(data.hashtags.map((h) => h.hashtag_text));

    } catch (e) {
      setHashtagError(e.response.data.message || e.message);
      console.error(e);
    }
  };

  // Update profile (username / affiliation / email)

  const updateUserData = async () => {
    try {
      const payload = {
        user_id: userId,
        username,
        first_name: firstName,
        last_name: lastName,
        birthday,
        affiliation,
        email,
        profile_photo_url: profilePicture
      };
      const { data: putData } = await axios.put(
        `${serverUrl}/users/`,
        payload,
        { withCredentials: true }
      );
      if (!putData.success) {
        console.error("Updating profile failed:", data.message);
      }
    } catch (e) {
      console.error("Error updating user:", e);
    }
  };

  // change password (with put → profile)
  const changePassword = async () => {
    if (newPassword !== confirmPassword) {
      return setPasswordError("Passwords do not match");
    }
    try {
      const payload = {
        user_id: userId,
        username,
        first_name: firstName,
        last_name: lastName,
        birthday,
        affiliation,
        email,
        profile_photo_url: profilePicture,
        password_hash: newPassword
      };

      await axios.put(
        `${serverUrl}/users/`,
        payload,
        { withCredentials: true }
      );

      setIsChangingPassword(false);
      setNewPassword("");
      setConfirmPassword("");
      setPasswordError("");

    } catch (e) {
      setPasswordError(e.response?.data?.message || e.message || "Error changing password");
      console.error(e);
    }
  };

  // assign new actor and make a new post
  const changeAssociateActor = async () => {
    try {
      const response = await axios.put(
        `${serverUrl}/users/`,
        {
          user_id: userId,
          actor_id: selectedActor.nconst,
          actor_name: selectedActor.primaryName,
          actor_embedding: selectedActor.path
        },
        { withCredentials: true }
      );

      console.log("Selected actor:", selectedActor);
      console.log("User ID:", userId);
      console.log("nconst:", selectedActor.nconst);

      if (response.data.success) {
        setAssociatedActor(selectedActor.primaryName);
        setIsChangingActor(false);
        setSelectedActor(null);

        // Make a new post
        const postResponse = await axios.post(
          `${serverUrl}/posts/`, {
          userId: userId,
          caption: `I am now associated with ${selectedActor.primaryName}!`,
          imageUrl: selectedActor.path,
        },
          { withCredentials: true }
        );

        if (postResponse.data.success) {
          console.log("Post created successfully!");
        } else {
          console.error("Failed to create post:", postResponse.data.message);
        }
      }
    } catch (error) {
      console.error("Error changing associated actor:", error);
    }
  }

  return (
    <div className="bg-gray-50 dark:bg-gray-800 min-h-screen
    text-gray-900 dark:text-gray-100">
      {/* HUD & edit toggle */}
      <div className="mb-[60px] z-10"> <NavigationHud /> </div>

      {/* Edit toggle */}
      {authorized && (
        <button
          onClick={() => {
            if (isEditing) updateUserData();
            setIsEditing(v => !v);
          }}
          className={
            `absolute right-10 top-20 text-3xl 
            hover:opacity-50 active:opacity-75 
            ${isEditing
              ? "text-green-500"
              : "text-black dark:text-white"}`}>
          <FaPencilAlt />
        </button>
      )}

      <div className="px-4 pt-4">
        {/* Profile Header */}
        <div className="flex items-start gap-4">
          {/* Avatar */}
          <img
            src={profilePicture}
            alt="Profile Picture"
            className="w-[100px] h-[100px] rounded-full border-2 select-none"
          />

          <div className="flex flex-col items-start gap-2">
            {/* Username */}
            <div className="relative">
              <span
                ref={usernameSpan}
                className="absolute inset-y-0 left-0 px-1 text-[28px] invisible"
              > {username} </span>
              <input
                type="text"
                ref={usernameRef}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                maxLength={30}
                className={`input-text text-[28px] min-w-[100px]
                  ${isEditing ? "outline outline-black" : "outline-none"}`}
              />
            </div>
            {/* Affiliation & Email */}
            {["affiliation", "email"].map((label, i) => {
              const isAff = i === 0;
              const spanRef = isAff ? affiliationSpan : emailSpan;
              const inputRef = isAff ? affiliationRef : emailRef;
              const value = isAff ? affiliation : email;
              const setter = isAff ? setAffiliation : setEmail;

              return (
                <div key={label} className="relative mt-1">
                  <span
                    ref={spanRef}
                    className="
                    absolute inset-y-0 left-0 px-1
                    text-[18px] invisible">
                    {value}
                  </span>
                  <input
                    type="text"
                    ref={inputRef}
                    value={value}
                    onChange={(e) => setter(e.target.value)}
                    maxLength={30}
                    className={`
                      input-text
                      text-[18px] min-w-[100px]
                      ${isEditing ? "outline outline-black" : "outline-none"}`} />
                </div>
              );
            })}

            {/* Hashtag Editor */}
            {isEditing && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={newHashtag}
                  onChange={(e) => setNewHashtag(e.target.value.trim())}
                  onKeyDown={(e) => e.key === "Enter" && addHashtag()}
                  className="input-tag"
                  placeholder="Add hashtag (e.g. #ai)"
                />
                <button
                  onClick={() => addHashtag()}
                  className="btn btn-white"
                >
                  Add
                </button>
                {hashtagError && (
                  <p className="text-red-500">{hashtagError}</p>
                )}
              </div>
            )}

            {/* Top Hashtags */}
            {isEditing && (
              <div className="mt-2">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Top Hashtags:
                </p>
                <div className="flex flex-wrap gap-2 mt-1">
                  {topHashtags.map(({ hashtag_text, count }) => (
                    <button
                      key={hashtag_text}
                      onClick={() => addHashtag(hashtag_text)}
                      className="
                      px-2 py-1 bg-gray-200 dark:bg-gray-600
                      rounded-full text-sm
                      text-gray-900 dark:text-gray-100 
                      hover:bg-gray-300 dark:hover:bg-gray-500"
                    >
                      {`${hashtag_text} (${count})`}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Associated Actor */}
            {associatedActor && (
              <div className="mt-4">
                <h2 className="text-xl font-bold">Associated Actor</h2>
                <div className="flex flex-wrap gap-2 mt-2">
                  <span className="
                  px-2 py-1 bg-gray-200 dark:bg-gray-600 
                  rounded-full text-sm
                  text-gray-900 dark:text-gray-100">
                    {associatedActor}
                  </span>
                </div>
              </div>
            )}

            {/* Existing User Hashtags (Interests) */}
            <div className="mt-4">
              <h2 className="text-xl font-bold">Hashtag Interests</h2>
              <div className="
              flex flex-wrap gap-2 mt-2 border-2
              border-gray-300 rounded-lg p-2
              bg-white dark:bg-gray-700 
              max-h-[200px] overflow-y-auto">
                {hashtags.map((tag) => (
                  <div
                    key={tag}
                    className="
                    flex items-center gap-1 px-2 py-1
                    bg-blue-200 dark:bg-blue-700
                    text-gray-900 dark:text-gray-100 
                    rounded-full"
                  >
                    <span>{tag}</span>
                    {isEditing && (
                      <button
                        onClick={() => removeHashtag(tag)}
                        className="
                        text-red-600 dark:text-red-400
                        font-bold text-xl ml-1
                        hover:opacity-50 active:opacity-75"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Actions: change actor / password */}

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() => setIsChangingActor(true)}
            className="btn btn-white"
          >
            Change Associated Actor
          </button>

          <button
            onClick={() => setIsChangingPassword(true)}
            className="btn btn-white"
          >
            Change Password
          </button>
        </div>

        {/* Change Actor Popup Screen */}
        {isChangingActor && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => {
              setIsChangingActor(false);
              setSelectedActor(null);
            }}
          >
            <div
              className="
              w-full max-w-lg
              p-6 bg-white dark:bg-gray-800
              border-2 rounded-xl
              flex flex-col items-center
              space-y-4"
              onClick={(e) => e.stopPropagation()}>
              <h2 className="text-xl font-bold text-center">Change Associated Actor</h2>
              <ActorSelector onActorSelect={actor => setSelectedActor(actor)} />
              {selectedActor && (
                <div className="flex flex-col items-center gap-2">
                  <p>Selected: {selectedActor.primaryName}</p>
                  <button
                    onClick={changeAssociateActor}
                    className="btn-primary">
                    Confirm
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Change Password Popup Screen*/}
        {isChangingPassword && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setIsChangingPassword(false)}
          >
            <div
              className=" flex flex-col gap-4 w-full max-w-md p-6 bg-white dark:bg-gray-800 border-2 rounded-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-2xl font-semibold">Change Your Password</h2>
              <input
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="New Password"
                className="w-full input-text"
              />
              <input
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Confirm Password"
                className="w-full input-text"
              />
              {passwordError && <p className="text-red-500">{passwordError}</p>}
              <button
                onClick={changePassword}
                className="btn-white mt-2"
              >Confirm</button>
            </div>
          </div>
        )}

        {/* Friend / Message Interaction Buttons */}
        {!authorized && (
          <div className="mt-4 flex gap-2 flex-wrap">
            {/* Add/Remove Friends */}
            <button
              className={`px-2 py-1 border-2 rounded-xl cursor-pointer
              ${isFriends
                  ? "bg-red-200 dark:bg-red-700"
                  : "bg-green-200 dark:bg-green-700"
                } text-gray-900 dark:text-gray-100
              hover:opacity-75 active:opacity-50`}
            >
              {isFriends ? "Remove Friend" : "Add Friend"}
            </button>
            {/* Message Button (shows up only when they're a friend */}
            {isFriends && (
              <button className="px-2 py-1 border-2 rounded-xl bg-white dark:bg-gray-700
                                 text-gray-900 dark:text-gray-100 hover:opacity-75"
              >
                Message
              </button>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

export default ProfilePage;