import { Component, type ReactNode } from 'react';

import { Notice } from './Notice';
import { Screen } from './Screen';

/** Shows this in place of the whole app when a screen breaks. React needs a class here */
export class CatchCrash extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  retry = () => this.setState({ broken: false });

  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <Screen title="Something broke">
        <Notice action={{ label: 'Try again', onPress: this.retry }}>
          That was our mistake. Everything you said is still safe.
        </Notice>
      </Screen>
    );
  }
}
