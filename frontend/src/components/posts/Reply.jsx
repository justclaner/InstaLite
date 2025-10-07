import {useState, useEffect} from 'react'

const Reply = ({commentId}) => {
  const [profilePicture, setProfilePicture] = useState(defaultImageUrl);
  const [username, setUsername] = useState("");
  const [agoTime, setAgoTime] = useState("0s");
  const [commentText, setCommentText] = useState("");
  return (
    <div>Reply</div>
  )
}

export default Reply