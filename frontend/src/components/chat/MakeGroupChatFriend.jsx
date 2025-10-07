import { RxCross1 } from "react-icons/rx";

const MakeGroupChatFriend = ({ userId, username, onRemove }) => (
  <div
    className="
      flex items-center justify-between
      w-full px-2 py-1
      border-b border-gray-300 dark:border-gray-600
      bg-white dark:bg-gray-800">
    <span className="text-lg text-gray-900 dark:text-gray-100 break-all">
      {username}
    </span>
    <button
      aria-label={`Remove ${username}`}
      onClick={() => onRemove(userId)}
      className="
        text-xl text-neutral-700 dark:text-neutral-400
        hover:text-neutral-500 active:text-neutral-800">
      <RxCross1 />
    </button>
  </div>
);

export default MakeGroupChatFriend;