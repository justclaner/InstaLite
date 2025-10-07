// Set up a Kafka client 

import pkg from 'kafkajs';
const { Kafka, CompressionTypes, CompressionCodecs } = pkg;
import SnappyCodec from 'kafkajs-snappy';

CompressionCodecs[CompressionTypes.Snappy] = SnappyCodec;

const kafka = new Kafka({
  clientId: 'my-app',
  brokers: ['localhost:9092', 'ec2-54-82-98-254.compute-1.amazonaws.com:9092', '54.82.98.254:9092']
});

export default kafka;