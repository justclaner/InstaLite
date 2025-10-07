import React from "react";
import { useNavigate } from "react-router";
import {
  IoMdPeople,
  IoMdPerson,
  IoIosPersonAdd,
} from "react-icons/io";
import { FaRobot } from "react-icons/fa";
import { FaHouse } from "react-icons/fa6";
import { RxHamburgerMenu } from "react-icons/rx";
import { IoChatbubble } from "react-icons/io5";
import { TbLogout } from "react-icons/tb";
import axios from "axios";
import { serverUrl } from "../../../config.js";
import { useAuth } from "../../context/AuthContext.jsx";

const SideBar = ({ isOpenSideBar, setIsOpenSideBar, sideBarRef }) => {
  const navigate = useNavigate();
  const closeSidebar = () => setIsOpenSideBar(false);
  const { userId, logout } = useAuth();

  const navItems = [
    {
      label: "Home",
      Icon: FaHouse,
      onClick: () => {
        navigate("/home");
        closeSidebar();
      }
    },
    {
      label: "Friends",
      Icon: IoMdPeople,
      onClick: () => {
        navigate("/friends");
        closeSidebar();
      }
    },
    {
      label: "Add Friends",
      Icon: IoIosPersonAdd,
      onClick: () => {
        navigate("/addFriend");
        closeSidebar();
      }
    },
    {
      label: "Chat",
      Icon: IoChatbubble,
      onClick: () => {
        navigate("/chat");
        closeSidebar();
      }
    },
    {
      label: "Profile",
      Icon: IoMdPerson,
      onClick: async () => {
        try {
          navigate(`/profile/${userId}`);
        } catch (e) {
          console.error("Profile navigation error:", e);
        } finally {
          closeSidebar();
        }
      }
    },
    {
      label: "Chat Bot",
      Icon: FaRobot,
      onClick: () => {
        navigate("/chatBot");
        closeSidebar();
      }
    }
  ];

  const handleLogout = async () => {
    try {
      await axios.get(`${serverUrl}/users/logout`);
    } catch (e) {
      console.error("Logout error:", e);
    }
    logout();
    navigate("/login");
  }

  return (
    <div
      ref={sideBarRef}
      className={`sidebar ${isOpenSideBar ? "translate-x-0" : "translate-x-full"}`}
    >
      {/* Hamburger Menu */}
      {/* Close button */}
      <div className="sidebar-close" onClick={closeSidebar} >
        <RxHamburgerMenu />
      </div>

      {/* Navigation Links */}
      <nav className="flex flex-col flex-1 overflow-y-auto">
        {navItems.map(({ label, Icon, onClick }) => (
          <div
            key={label}
            className="sidebar-item"
            onClick={onClick}>
            <Icon className="text-2xl" />
            <span>{label}</span>
          </div>
        ))}
      </nav>

      {/* Log Out */}
      <div className="mt-auto sidebar-item"
        onClick={handleLogout}>
        <TbLogout className="text-2xl" />
        <span>
          Log Out
        </span>
      </div>
    </div>
  );
};

export default SideBar;
