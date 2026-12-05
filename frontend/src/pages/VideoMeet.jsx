
import React, { useEffect, useRef, useState } from 'react';
import io from "socket.io-client";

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

export default function VideoMeet() {

    var socketRef = useRef();  //Stores the Socket.IO client connection
    var socketIdRef = useRef();  //Stores the unique socket ID assigned to the current participant

    let localVideoref = useRef(); //This is a reference to our own video HTML element



    //Camera and microphone states
    let [videoAvailable, setVideoAvailable] = useState(true);   //	Whether camera access is available.
    let [audioAvailable, setAudioAvailable] = useState(true);

    let [video, setVideo] = useState([]);                       //Whether the camera should currently be enabled.
    let [audio, setAudio] = useState();

    //Screen-sharing states
    let [screen, setScreen] = useState();  //Whether the browser supports screen capture
    let [screenAvailable, setScreenAvailable] = useState(); //Whether the participant wants to share their screen

    //Chat states
    let [messages, setMessages] = useState([]);
    let [message, setMessage] = useState("");
    let [newMessages, setNewMessages] = useState(3);
    let [showModal, setModal] = useState(true);

    //. Username states
    let [askForUsername, setAskForUsername] = useState(true);  //Controls whether the username screen is displayed.
    let [username, setUsername] = useState("");  //Stores the entered username.

    let [videos, setVideos] = useState([]);    //This state stores video streams received from other participants.
    //React will use this array to render multiple remote video elements.

    const [localStream, setLocalStream] = useState(null);   //we need a variable to hold our local stream


    const remoteVideoRef = useRef(null);  //we need a reference to the video element where the remote participant's video will appear
    const [remoteStreams, setRemoteStreams] = useState({}); //to store remote streams for multiple participants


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

        setLocalStream(stream);

        localVideoref.current.srcObject = stream;

    };
    useEffect(() => {

        if (video !== undefined && audio !== undefined) {
            getUserMedia();
        }

    }, [video, audio]);

    let connect = () => {

        setAskForUsername(false);

        getMedia();

    };

    let getMedia = () => {

        setVideo(videoAvailable);

        setAudio(audioAvailable);

        connectToSocketServer();

    };

    const connectToSocketServer = () => {
        socketRef.current = io(server_url);

        socketRef.current.on("connect", () => {
            socketIdRef.current = socketRef.current.id;

            console.log("Connected:", socketIdRef.current);
            console.log("URL :", window.location.href);

            socketRef.current.emit("join-call", window.location.href);
        });


        socketRef.current.on("user-joined", async (id, clients) => {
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

        localStream.getTracks().forEach((track) => {
            peerConnection.addTrack(track, localStream);
        });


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



    return (
        <div>

            {askForUsername === true ? (
                <div>
                    <h2>Enter into Lobby</h2>

                    <TextField
                        label="Username"
                        value={username}
                        onChange={e => setUsername(e.target.value)}
                    />

                    <Button
                        variant="contained"
                        onClick={connect}
                    >
                        Connect
                    </Button>
                </div>
            ) : (
                <div>
                    Meeting Started
                </div>
            )}

            <div>
                <video
                    ref={localVideoref}
                    autoPlay
                    muted
                    playsInline
                />
            </div>

        </div>
    );

}