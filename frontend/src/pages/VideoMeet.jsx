
import React, { useEffect, useRef, useState } from 'react';
import io from "socket.io-client";
import "../styles/videoMeet.css";

import { Badge, IconButton, TextField, Button } from '@mui/material';

import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff';
import CallEndIcon from '@mui/icons-material/CallEnd';
import MicIcon from '@mui/icons-material/Mic';
import MicOffIcon from '@mui/icons-material/MicOff';
import ScreenShareIcon from '@mui/icons-material/ScreenShare';
import StopScreenShareIcon from '@mui/icons-material/StopScreenShare';
import ChatIcon from '@mui/icons-material/Chat';


import server from "../environment/server.js";

const server_url = server;

var connections = {};   //It is an object that stores peer connections for different participants.
var pendingCandidates = {};

const peerConfigConnections = {
    iceServers: [
        {
            urls: "stun:stun.l.google.com:19302"
        }
    ]
};

function RemoteVideo({ stream }) {
    const videoRef = useRef(null);

    useEffect(() => {
        if (videoRef.current) {
            videoRef.current.srcObject = stream;
        }
    }, [stream]);

    return (
        <video
            ref={videoRef}
            autoPlay
            playsInline
        />
    );
}

export default function VideoMeet() {

    var socketRef = useRef();  //Stores the Socket.IO client connection
    var socketIdRef = useRef();  //Stores the unique socket ID assigned to the current participant

    let localVideoref = useRef(); //This is a reference to our own video HTML element

    const localStreamRef = useRef(null);  //gives us immediate access to the latest stream without depending on React's asynchronous state update

    const messagesEndRef = useRef(null);   //We'll use this reference for automatic scrolling

    //Camera and microphone states
    let [videoAvailable, setVideoAvailable] = useState(true);   //	Whether camera access is available.
    let [audioAvailable, setAudioAvailable] = useState(true);

    let [video, setVideo] = useState([]);                       //Whether the camera should currently be enabled.
    let [audio, setAudio] = useState();

    const [isAudioOn, setIsAudioOn] = useState(true);
    const [isVideoOn, setIsVideoOn] = useState(true);         //These states represent the current microphone and camera status

    //Screen-sharing states
    const screenStreamRef = useRef(null);  //screenStreamRef stores the screen-sharing stream.
    const [isScreenSharing, setIsScreenSharing] = useState(false); //isScreenSharing tells React whether screen sharing is currently active..

    //Chat states
    let [messages, setMessages] = useState([]);
    let [message, setMessage] = useState("");
    let [newMessages, setNewMessages] = useState(3);
    let [showModal, setModal] = useState(false);
    const [isTyping, setIsTyping] = useState(false);

    //. Username states
    let [askForUsername, setAskForUsername] = useState(true);  //Controls whether the username screen is displayed.
    let [username, setUsername] = useState("");  //Stores the entered username.

    const [localStream, setLocalStream] = useState(null);   //we need a variable to hold our local stream


    const [remoteStreams, setRemoteStreams] = useState({}); //to store remote streams for multiple participants
    const [remoteUsers, setRemoteUsers] = useState({});


    const sendMessage = () => {

        if (message.trim() !== "" && socketRef.current?.connected) {  //It checks whether the socket exists and is connected before attempting to send a message

            socketRef.current.emit("chat-message", message, username);

            setMessage("");

        }

    };

    const getPermissions = async () => {
        try {
            const videoPermission = await navigator.mediaDevices.getUserMedia({
                video: true
            });

            if (videoPermission) {
                setVideoAvailable(true);
                console.log("Video permission granted");
            }

            const audioPermission = await navigator.mediaDevices.getUserMedia({
                audio: true
            });

            if (audioPermission) {
                setAudioAvailable(true);
                console.log("Audio permission granted");
            }

        } catch (error) {
            console.log(error);
        }
    };

    useEffect(() => {
        getPermissions();     ///We want to request permissions when the component mounts, not every time the component renders.
    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({   //moves the chat view to the latest message.
            behavior: "smooth"
        });
    }, [messages]);

    useEffect(() => {

        if (video !== undefined && audio !== undefined) {
            getUserMedia();
        }

    }, [video, audio]);


    const toggleAudio = () => {
        const audioTracks = localStreamRef.current?.getAudioTracks();

        if (!audioTracks || audioTracks.length === 0) return;

        const newStatus = !isAudioOn;

        audioTracks.forEach((track) => {
            track.enabled = newStatus;
        });

        setIsAudioOn(newStatus);
    };

    const toggleVideo = () => {
        const videoTracks = localStreamRef.current?.getVideoTracks();

        if (!videoTracks || videoTracks.length === 0) return;

        const newStatus = !isVideoOn;

        videoTracks.forEach((track) => {
            track.enabled = newStatus;
        });

        setIsVideoOn(newStatus);
    };



    let getUserMedia = () => {

        if ((video && videoAvailable) || (audio && audioAvailable)) {

            navigator.mediaDevices.getUserMedia({          //This returns a Promise that resolves to a MediaStream
                video: video,
                audio: audio
            })
                .then(getUserMediaSuccess)
                .catch((e) => console.log(e));

        }

    };

    let getUserMediaSuccess = (stream) => {
        window.localStream = stream;

        setIsAudioOn(stream.getAudioTracks().some(track => track.enabled));
        setIsVideoOn(stream.getVideoTracks().some(track => track.enabled));

        localStreamRef.current = stream;
        setLocalStream(stream);

        localVideoref.current.srcObject = stream;

        connectToSocketServer();

    };


    let connect = () => {

        setAskForUsername(false);

        getMedia();

    };

    let getMedia = () => {
        setVideo(videoAvailable);
        setAudio(audioAvailable);
        //removed connectToSocketServer() from here because the media stream is not ready yet
    };


    const connectToSocketServer = () => {
        socketRef.current = io(server_url);

        socketRef.current.on("connect", () => {
            socketIdRef.current = socketRef.current.id;

            console.log("Connected:", socketIdRef.current);
            console.log("URL :", window.location.href);

            socketRef.current.emit("join-call", window.location.href, username);
        });


        socketRef.current.on("user-joined", async (id, clients, joinedUsername) => {
            setRemoteUsers(prev => ({
                ...prev,
                [id]: joinedUsername
            }));
            console.log("User joined:", id);
            console.log("Participants:", clients);

            const peerConnection = createPeerConnection(id);

            const offer = await peerConnection.createOffer();

            await peerConnection.setLocalDescription(offer);

            socketRef.current.emit("signal", id, {
                type: "offer",
                description: peerConnection.localDescription
            });

        });

        socketRef.current.on("existing-users", (users) => {   //When someone joins a meeting, they also need to know the names and IDs of participants who were already there
            const usersObject = {};

            users.forEach(({ socketId, username }) => {
                usersObject[socketId] = username;
            });

            setRemoteUsers(usersObject);
        });


        socketRef.current.on("user-left", (id) => {

            if (connections[id]) {
                connections[id].close();
                delete connections[id];
            }

            setRemoteStreams((prev) => {
                const updatedStreams = { ...prev };
                delete updatedStreams[id];
                return updatedStreams;
            });

            setRemoteUsers(prev => {
                const updatedUsers = { ...prev };
                delete updatedUsers[id];
                return updatedUsers;
            });

        });


        socketRef.current.on("chat-message", (data, sender, socketIdSender) => {

            setMessages((prevMessages) => [
                ...prevMessages,
                {
                    sender: sender,
                    data: data,
                    socketIdSender: socketIdSender
                }
            ]);

        });

        socketRef.current.on("signal", async (fromId, message) => {

            if (message.type === "offer") {

                const peerConnection = createPeerConnection(fromId);

                await peerConnection.setRemoteDescription(

                    new RTCSessionDescription(message.description)
                );

                await addPendingCandidates(peerConnection, fromId);


                const answer = await peerConnection.createAnswer();

                await peerConnection.setLocalDescription(answer);

                socketRef.current.emit("signal", fromId, {
                    type: "answer",
                    description: peerConnection.localDescription
                });

            }

            else if (message.type === "answer") {

                const peerConnection = connections[fromId];

                await peerConnection.setRemoteDescription(
                    new RTCSessionDescription(message.description)
                );

                await addPendingCandidates(peerConnection, fromId);

            }

            else if (message.type === "candidate") {

                const peerConnection = connections[fromId];

                if (peerConnection && peerConnection.remoteDescription) {

                    await peerConnection.addIceCandidate(new RTCIceCandidate(message.candidate));

                } else {

                    if (!pendingCandidates[fromId]) {
                        pendingCandidates[fromId] = [];
                    }

                    pendingCandidates[fromId].push(message.candidate);
                }
            }

        });

    };

    const addPendingCandidates = async (peerConnection, fromId) => {

        if (pendingCandidates[fromId]) {

            for (const candidate of pendingCandidates[fromId]) {
                await peerConnection.addIceCandidate(
                    new RTCIceCandidate(candidate)
                );
            }

            delete pendingCandidates[fromId];
        }
    };



    const createPeerConnection = (remoteSocketId) => {

        const peerConnection = new RTCPeerConnection(peerConfigConnections);   //create a new WebRTC peer connection

        connections[remoteSocketId] = peerConnection;
        console.log("-------------Peer connection created for:", remoteSocketId, "--------------connection object:", connections);

        const cameraStream = localStreamRef.current;

        const screenStream = screenStreamRef.current;

        const videoTrack = (screenStream?.getVideoTracks()[0]) || (cameraStream?.getVideoTracks()[0]);

        if (videoTrack) {
            peerConnection.addTrack(videoTrack, cameraStream);
        }

        cameraStream?.getAudioTracks().forEach((track) => {
            peerConnection.addTrack(track, cameraStream);
        })


        // localStreamRef.current.getTracks().forEach((track) => {
        //     peerConnection.addTrack(track, localStreamRef.current);
        // });


        peerConnection.ontrack = (event) => {   //Whenever a remote media track arrives through this peer connection, this function executes
            console.log("Remote track received:", event);
            const remoteStream = event.streams[0];
            setRemoteStreams((prev) => (
                { ...prev, [remoteSocketId]: remoteStream }
            ));
        };


        peerConnection.onicecandidate = (event) => {

            if (event.candidate) {

                socketRef.current.emit("signal", remoteSocketId, {    //The intended receiver
                    type: "candidate",
                    candidate: event.candidate.toJSON()
                });

            }

        };

        return peerConnection;
    };

    //----Screen sharing functions
    const replaceVideoTrack = async (newTrack) => {
        for (const peerConnection of Object.values(connections)) {
            const videoSender = peerConnection
                .getSenders()
                .find(sender => sender.track?.kind === "video");

            if (videoSender) {
                await videoSender.replaceTrack(newTrack);
            }
        }
    };

    const startScreenShare = async () => {
        try {
            const screenStream = await navigator.mediaDevices.getDisplayMedia({
                video: true
            });

            const screenTrack = screenStream.getVideoTracks()[0];

            screenStreamRef.current = screenStream;

            if (localVideoref.current) {
                localVideoref.current.srcObject = screenStream;
            }

            await replaceVideoTrack(screenTrack);

            screenTrack.onended = () => {
                stopScreenShare();
            };

            setIsScreenSharing(true);

        } catch (error) {
            console.error("Error sharing screen:", error);
        }
    };

    const stopScreenShare = async () => {
        const cameraTrack = localStreamRef.current?.getVideoTracks()[0];

        if (!cameraTrack) return;

        await replaceVideoTrack(cameraTrack);

        if (localVideoref.current) {
            localVideoref.current.srcObject = localStreamRef.current;
        }

        screenStreamRef.current?.getTracks().forEach((track) => {
            track.stop();
        });

        screenStreamRef.current = null;

        setIsScreenSharing(false);
    };


    const leaveMeeting = () => {

        localStreamRef.current?.getTracks().forEach((track) => {
            track.stop();
        });

        screenStreamRef.current?.getTracks().forEach((track) => {
            track.stop();
        });

        Object.values(connections).forEach((peerConnection) => {
            peerConnection.close();


        });

        connections = {};
        if (socketRef.current) {
            socketRef.current.disconnect();
            socketRef.current = null;
        }

        localStreamRef.current = null;
        screenStreamRef.current = null;

        if (localVideoref.current) {
            localVideoref.current.srcObject = null;
        }

        setLocalStream(null);
        setRemoteStreams({});
        setRemoteUsers({});
        setVideos([]);
        setIsScreenSharing(false);
        setVideo(undefined);
        setAudio(undefined); //Reset video and audio states when leaving because When reconnecting: getMedia() tries to set video and audio to the same values they already had
        setAskForUsername(true);  //When we set askForUsername to true, React renders the lobby again
    };




    return (
        <div className="meeting-app">

            {askForUsername ? (

                <div className="lobby-container">
                    <h2>Enter into Nex-Meet</h2>

                    <TextField
                        label="Username"
                        value={username}
                        onChange={e => {
                            setUsername(e.target.value);
                            setIsTyping(e.target.value.length > 0);
                        }
                        }
                        sx={
                            {
                                input: {
                                    color: "white",
                                    WebkitTextFillColor: "white",
                                },
                                label: { color: "white" },
                                "& label.Mui-focused, & label.MuiInputLabel-shrink": { color: "#ffffff" },
                                "& .MuiOutlinedInput-root": {
                                    "& fieldset": {
                                        borderColor: "white"
                                    },
                                    "&:hover fieldset": {
                                        borderColor: "white"
                                    },
                                    "&.Mui-focused fieldset": {
                                        borderColor: "white"
                                    },
                                    "& input:autofill, & input:-webkit-autofill, & input:-webkit-autofill:hover, & input:-webkit-autofill:focus, & input:-webkit-autofill:active": {
                                        WebkitTextFillColor: "white !important",
                                        WebkitBoxShadow: "0 0 0 1000px #468ff06e inset !important",
                                        caretColor: "white",
                                        transition: "background-color 5000s ease-in-out 0s",
                                    },
                                },

                            }}
                    />

                    <Button
                        variant="outlined"
                        onClick={connect}
                        disabled={!username.trim()}
                        sx={{
                            color: "white",
                            borderColor: isTyping ? "skyblue" : "white",
                            backgroundColor: isTyping ? "#0485ee" : "transparent",
                            "&:hover": {
                                backgroundColor: isTyping ? "#00aeff" : "rgba(131, 54, 54, 0.1)",
                                borderColor: "#79d5ff"
                            },
                            "&.Mui-disabled": {
                                color: "white",
                                borderColor: "white"
                            }
                        }}
                    >
                        Connect
                    </Button>
                </div>

            ) : (

                <div className="meeting-screen">

                    {/* Remote participants area */}
                    <div className="meeting-stage">

                        <div className="remote-grid">

                            {Object.entries(remoteStreams).map(([socketId, stream]) => (

                                <div className="video-tile" key={socketId}>

                                    <RemoteVideo stream={stream} />

                                    <div className="participant-info">
                                        <span>
                                            {remoteUsers[socketId] || "Unknown participant"}
                                        </span>

                                        <small>ID: {socketId}</small>
                                    </div>

                                </div>

                            ))}

                        </div>

                        {/* Local video preview */}
                        <div className="local-video-tile">

                            <video
                                ref={localVideoref}
                                autoPlay
                                muted
                                playsInline
                            />

                            <div className="participant-info">
                                <span>{username} (You)</span>
                                <small>ID: {socketIdRef.current}</small>
                            </div>

                        </div>

                        {/* Chat panel */}
                        {showModal && (

                            <div className="chat-panel">

                                <h3>Meeting Chat</h3>

                                <div className="chat-messages">

                                    {messages.map((item, index) => {

                                        const isMyMessage =
                                            item.socketIdSender === socketIdRef.current;

                                        return (
                                            <div
                                                key={index}
                                                className={`chat-message ${isMyMessage ? "my-message" : "other-message"
                                                    }`}
                                            >
                                                <strong>
                                                    {isMyMessage ? "You" : item.sender}
                                                </strong>

                                                <p>{item.data}</p>
                                            </div>
                                        );

                                    })}

                                    <div ref={messagesEndRef} />

                                </div>

                                <div className="chat-input">

                                    <TextField
                                        value={message}
                                        onChange={(e) => setMessage(e.target.value)}
                                        placeholder="Type a message..."
                                        fullWidth
                                        size="small"
                                    />

                                    <Button
                                        variant="contained"
                                        onClick={sendMessage}
                                    >
                                        Send
                                    </Button>

                                </div>

                            </div>

                        )}

                    </div>

                    {/* Bottom meeting controls */}
                    <div className="meeting-toolbar">

                        <IconButton
                            onClick={toggleVideo}
                            title="Toggle camera"
                            className="toolbar-button"
                        >
                            {isVideoOn ? <VideocamIcon /> : <VideocamOffIcon />}
                        </IconButton>

                        <IconButton
                            onClick={leaveMeeting}
                            title="Leave meeting"
                            className="leave-button"
                        >
                            <CallEndIcon />
                        </IconButton>

                        <IconButton
                            onClick={toggleAudio}
                            title="Toggle microphone"
                            className="toolbar-button"
                        >
                            {isAudioOn ? <MicIcon /> : <MicOffIcon />}
                        </IconButton>

                        <IconButton
                            onClick={isScreenSharing ? stopScreenShare : startScreenShare}
                            title="Toggle screen sharing"
                            className="toolbar-button"
                        >
                            {isScreenSharing
                                ? <StopScreenShareIcon />
                                : <ScreenShareIcon />
                            }
                        </IconButton>

                        <IconButton
                            onClick={() => setModal(prev => !prev)}
                            title="Toggle chat"
                            className="toolbar-button"
                        >
                            <ChatIcon />
                        </IconButton>

                    </div>

                </div>

            )}

        </div>
    );
}