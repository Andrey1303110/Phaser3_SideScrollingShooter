const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const package = require('./package.json');

module.exports = (_env, { mode } = {}) => ({
  entry: path.resolve(__dirname, './src/scripts/main.js'),

  mode: "development",
  devtool: mode === 'production' ? 'hidden-source-map' : 'source-map',

  output: {
    filename: '[name].js',
    chunkFilename: '[name].js',
    // Keep production debugging data outside the public site and WebView assets.
    sourceMapFilename: mode === 'production'
      ? `../android-local/maps/${package.version}/[file].[contenthash].map`
      : '[file].map',
    clean: true,
    path: path.resolve(__dirname, './dist'),
  },

  module: {
    rules: [
      {
        test: /\.js$/,
        exclude: /node_modules/,
        use: ['babel-loader'],
      },
      {
        test: /\.(png|svg|jpg|gif|mp3|wav)$/,
        type: 'asset/resource',
      },
    ],
  },

  optimization: {
    splitChunks: {
      cacheGroups: {
        vendor: {
          test: /[\\/]node_modules[\\/]/,
          name: 'phaser',
          enforce: true,
          chunks: 'initial',
        },
      },
    },
  },
  
  devServer: {
    static: path.resolve(__dirname, "./dist"),
  },

  plugins: [
    new CopyWebpackPlugin({
      patterns: [
        { from: 'src/assets/', to: 'assets/' },
        { from: 'favicon.ico', to: 'favicon.ico' },
        { from: 'src/manifest.json', to: 'manifest.json' },
        { from: 'browserconfig.xml', to: 'browserconfig.xml' },
      ],
    }),
    new HtmlWebpackPlugin({
      template: path.resolve(__dirname, './index.html'),
      filename: 'index.html',
      title: package.description,
      inject: 'body',
      hot: true,
    }),
  ],

  resolve: {
    extensions: ['.js'],
  },
});
