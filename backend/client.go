package main

import (
	"log"
	"sync/atomic"

	"github.com/gorilla/websocket"
)

var clientCounter int32

type Client struct {
	id   int32
	hub  *Hub
	conn *websocket.Conn
	send chan []byte
}

func newClient(hub *Hub, conn *websocket.Conn) *Client {
	id := atomic.AddInt32(&clientCounter, 1)
	log.Printf("Creating Client %d\n", id)

	return &Client{
		id:   id,
		hub:  hub,
		conn: conn,
		send: make(chan []byte, 256),
	}
}

func (c *Client) readPump() {
	defer func() {
		log.Printf("Client %d readPump stopped\n", c.id)
		c.hub.unregister <- c
		c.conn.Close()
	}()

	for {
		_, message, err := c.conn.ReadMessage()
		if err != nil {
			break
		}

		log.Printf("Client %d sent: %s\n", c.id, string(message))
		c.hub.broadcast <- message
	}
}

func (c *Client) writePump() {
	defer c.conn.Close()

	for message := range c.send {
		log.Printf("Sending to Client %d: %s\n", c.id, string(message))
		err := c.conn.WriteMessage(websocket.TextMessage, message)
		if err != nil {
			break
		}
	}
}
