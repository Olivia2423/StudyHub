import React, { useState } from 'react';
import { Modal, Button, Form } from 'react-bootstrap';
import './FlagIcon.css'; // Create a CSS file for styling

const FlagIcon = () => {
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState('');

  const handleClose = () => setShow(false);
  const handleShow = () => setShow(true);

  const handleSubmit = (e) => {
    e.preventDefault();
    // Handle the message submission logic here
    console.log('Message sent:', message);
    setMessage('');
    handleClose();
  };

  return (
    <>
      <div className="flag-icon" onClick={handleShow}>
        <span role="img" aria-label="flag">🚩</span>
      </div>

      <Modal show={show} onHide={handleClose}>
        <Modal.Header closeButton>
          <Modal.Title>Report Issue & Bugs</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleSubmit}>
            <Form.Group controlId="formMessage">
              <Form.Label>Your Message</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </Form.Group>
            <Button variant="primary" type="submit">
              Send
            </Button>
          </Form>
        </Modal.Body>
      </Modal>
    </>
  );
};

export default FlagIcon; 