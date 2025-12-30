import app from './app';

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/health`);
});

server.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} is already in use.`);
    console.error(`💡 Try one of the following:`);
    console.error(`   1. Kill the process using port ${PORT}:`);
    console.error(`      Windows: taskkill /PID <process_id> /F`);
    console.error(`      Or use: npx kill-port ${PORT}`);
    console.error(`   2. Use a different port by setting PORT in .env file`);
    console.error(`   3. Change the default port in server.ts`);
    process.exit(1);
  } else {
    console.error('❌ Server error:', error);
    process.exit(1);
  }
});

