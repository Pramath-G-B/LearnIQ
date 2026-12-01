BEGIN;
INSERT INTO concepts(name) VALUES ('Congestion Control'), ('Flow Control'), ('Networking Basics') ON CONFLICT(name) DO NOTHING;
INSERT INTO questions(concept_id, question_text, reference_answer, rubric_points)
SELECT c.id, v.question, v.answer, v.rubric::jsonb
FROM (VALUES
('Congestion Control','What is TCP congestion control?','TCP congestion control prevents network overload by adjusting the congestion window in response to congestion signals.','["Prevents network overload","Adjusts congestion window","Responds to congestion signals"]'),
('Congestion Control','Explain additive increase multiplicative decrease (AIMD).','In congestion avoidance TCP increases its congestion window additively and reduces it multiplicatively when congestion is detected.','["Additive window increase","Multiplicative window decrease","Responds to congestion"]'),
('Flow Control','What is TCP flow control?','TCP flow control prevents a fast sender from overwhelming the receiver by limiting outstanding data according to the advertised receive window.','["Protects receiver","Advertised receive window","Limits outstanding data"]'),
('Flow Control','What happens when a TCP receiver advertises a zero window?','The sender stops sending new data and uses window probes to discover when receive space becomes available.','["Stops new data","Window probes","Resumes when window opens"]'),
('Networking Basics','What is the difference between a router and a switch?','A typical layer-2 switch forwards frames using MAC addresses within a LAN; a router forwards packets between networks using IP addresses.','["Switch uses MAC addresses","Router uses IP addresses","Router connects networks"]'),
('Networking Basics','Compare TCP and UDP.','TCP provides connection-oriented reliable ordered delivery; UDP is connectionless and does not guarantee delivery or ordering.','["TCP connection-oriented","TCP reliable ordered delivery","UDP connectionless without delivery guarantees"]')
) AS v(concept, question, answer, rubric) JOIN concepts c ON c.name=v.concept
ON CONFLICT(concept_id, question_text) DO UPDATE SET reference_answer=EXCLUDED.reference_answer, rubric_points=EXCLUDED.rubric_points;
COMMIT;
