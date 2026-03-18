package main

type SyncMessage struct {
	Type       string  `json:"type"`
	Action     string  `json:"action,omitempty"`
	Time       float64 `json:"time,omitempty"`
	Paused     bool    `json:"paused,omitempty"`
	Controller int32   `json:"controller,omitempty"`
}

type Hub struct {
	clients    map[*Client]bool
	broadcast  chan []byte
	register   chan *Client
	unregister chan *Client
	controller int32
}
