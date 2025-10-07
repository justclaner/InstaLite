import { useState, useRef, useEffect } from "react";
import NavigationBar from "./NavigationBar.jsx";
import SideBar from "./SideBar.jsx";

const NavigationHud = () => {
  const [isOpenSideBar, setIsOpenSideBar] = useState(false);
  const sideBar = useRef(null);

  useEffect(() => {
    if (!sideBar.current) return;
    sideBar.current.style.transform = isOpenSideBar 
    ? "translateX(0%)" // close
    : "translateX(1000%)" // open
  }, [isOpenSideBar]);

  //fetch userId later

  return (
    <div className="relative">
      <NavigationBar
        isOpenSideBar={isOpenSideBar}
        setIsOpenSideBar={setIsOpenSideBar}
      />
      <div>
        <div
          style={{ visibility: isOpenSideBar ? "visible" : "hidden" }}
          className="fixed inset-0"
          onClick={() => setIsOpenSideBar(false)}
        ></div>
        <SideBar
          isOpenSideBar={isOpenSideBar}
          setIsOpenSideBar={setIsOpenSideBar}
          sideBarRef={sideBar}
        />
      </div>
    </div>
  );
};

export default NavigationHud;
