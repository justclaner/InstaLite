## Connecting to Kafka server

Run this command in a separate terminal to set up the tunnel:

`ssh -i ~/nets2120/nets2120_tunnel -4 -L 9092:localhost:9092 sshtunnel@ec2-18-218-240-208.us-east-2.compute.amazonaws.com`

Uncomment this from `consumer.js` to reconsume messages from the beginning:

// Reset the offset to the beginning

// console.log('Resetting offset to beginning...');

// await consumer.seek({ topic: TOPIC_NAME, partition: 0, offset: '0' });
