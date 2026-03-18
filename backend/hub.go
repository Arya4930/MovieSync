package main

import (
	"encoding/json"
	"log"
)

func NewHub() *Hub {
	return &Hub{
		clients:    make(map[*Client]bool),
		broadcast:  make(chan []byte),
		register:   make(chan *Client),
		unregister: make(chan *Client),
	}
}

func (h *Hub) Run() {
	for {
		select {
		case client := <-h.register:
			h.clients[client] = true
			log.Printf("Client %d connected. Total Clients: %d", client.id, len(h.clients))

		case client := <-h.unregister:
			if _, ok := h.clients[client]; ok {
				delete(h.clients, client)
				close(client.send)
				log.Printf("Client %d disconnected. Total Clients: %d\n", client.id, len(h.clients))
			}

		case message := <-h.broadcast:
			log.Printf("📢 Broadcasting message: %s\n", string(message))

			var msg SyncMessage
			err := json.Unmarshal(message, &msg)
			if err != nil {
				log.Printf("Error unmarshalling message: %v\n", err)
				continue
			}

			if msg.Type == "control" {
				h.controller = msg.Controller

				log.Printf("Controller updated to Client %d\n", h.controller)
				for client := range h.clients {
					client.send <- message
				}

				continue
			}
			if msg.Type == "sync-check" {
				if msg.Controller != h.controller {
					continue
				}

				for client := range h.clients {
					client.send <- message
				}
			}
		}
	}
}
