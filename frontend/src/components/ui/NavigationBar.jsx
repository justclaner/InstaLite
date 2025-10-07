import { useState, useEffect } from "react";
import { SiAirtel } from "react-icons/si";
import { RxHamburgerMenu } from "react-icons/rx";
import { FaHouse } from "react-icons/fa6";
import { useNavigate } from "react-router";
import { serverUrl, defaultImageUrl } from "../../../config.js";
import { useAuth } from "../../context/AuthContext.jsx";
import axios from "axios";

const NavigationBar = ({ isOpenSideBar, setIsOpenSideBar }) => {
  // const [userId, setUserId] = useState(-1);
  const [userImageUrl, setUserImageUrl] = useState(defaultImageUrl);
  const { userId } = useAuth();

  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("theme") === "dark"
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem("theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    const getUserInfo = async () => {
      try {
        const userResponse = await axios.get(
          `${serverUrl}/users/id/${userId}`);
        if (userResponse.data.success && userResponse.data.user) {
          setUserImageUrl(userResponse.data.user.profile_photo_url);
        }
      } catch (e) {
        console.error(e);
      }
    };

    getUserInfo();
  }, []);

  const navigate = useNavigate();
  return (
    <div
      className="
        fixed top-0 w-full h-[60px]
        bg-neutral-200 dark:bg-neutral-800
        border-b border-neutral-300 dark:border-neutral-700
        px-5 py-2 z-20
      "
    >
      <div className="flex items-center text-neutral-800 dark:text-neutral-100">
        {/* Logo */}
        <div
          className="flex gap-2 items-center cursor-pointer select-none"
          onClick={() => navigate(`/home`)}
        >
          <SiAirtel className="text-2xl" />
          <h1 className="text-lg sm:text-3xl">InstaLite</h1>
          {/* </div> */}
        </div>

        {/* Search bar */}
        {/* <input
          type="text"
          className="text-md sm:text-2xl px-2 py-1 bg-white rounded-lg border-2 border-black w-[60%] "
          placeholder="Search..."
        /> */}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Navigation Icons*/}
        <div className="flex gap-5 items-center">

          {/* Feed/Home */}
          <FaHouse
            className="text-lg sm:text-3xl hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
            onClick={() => navigate(`/home`)}
          />

          {/* Profile */}
          <img
            src={userImageUrl}
            alt="Profile"
            className="
              w-[35px] h-[35px] object-cover rounded-[50%]
              border-2 border-neutral-400 dark:border-neutral-600
              hover:opacity-75 cursor-pointer
            "
            onClick={() => navigate(`/profile/${userId}`)}
          />

          {/* Menu/Settings */}
          <RxHamburgerMenu
            className="text-lg sm:text-3xl hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
            onClick={() => setIsOpenSideBar(!isOpenSideBar)}
          />

          {/* Animated Light/Dark Toggle */}
          <label className="relative inline-block w-12 h-6 cursor-pointer">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={darkMode}
              onChange={() => setDarkMode((d) => !d)}
            />
            <span className="
              absolute inset-0 bg-gray-300 rounded-full
              peer-checked:bg-gray-700
              transition-colors duration-300
            " />
            <span className="
              absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow
              peer-checked:translate-x-6
              transition-transform duration-300
            " />
          </label>
        </div>
      </div>
    </div>
  );
};

export default NavigationBar;
